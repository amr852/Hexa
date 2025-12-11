import FoodDeliveryApplication from "../models/FoodDeliveryApplication.js";
import VendorApplication from "../models/vendorApplication.js";
import cloudinary from "../config/cloudinary.js";
import Wallet from "../models/Wallet.js";
import Transaction from "../models/Transaction.js";
import Cart from "../models/Cart.js";

export const applyForFoodDelivery = async (req, res) => {
  try {
    const vendorId = req.user._id;
    const { deliveryHours, contactNumber, boothId, serviceName } = req.body;
    let menuItems = req.body.menuItems;

    // Parse menuItems if it's a string
    if (typeof menuItems === 'string') {
        try {
            menuItems = JSON.parse(menuItems);
        } catch (e) {
            return res.status(400).json({ message: "Invalid menu items format" });
        }
    }

    if (!menuItems || !Array.isArray(menuItems) || menuItems.length === 0) {
      return res.status(400).json({ message: "At least one menu item is required." });
    }

    if (!deliveryHours || !contactNumber || !boothId || !serviceName) {
      return res
        .status(400)
        .json({ message: "Please provide all required fields (Service Name, Booth, etc)." });
    }

    // Verify booth existence and ownership
    const boothApp = await VendorApplication.findOne({
      _id: boothId,
      vendor: vendorId,
      applicationType: "booth",
      status: "confirmed" // Strictly require confirmed (paid) status
    });

    if (!boothApp) {
      return res.status(400).json({ message: "Invalid or unconfirmed booth selected." });
    }

    // Check for existing active application for THIS booth
    const existingApplication = await FoodDeliveryApplication.findOne({
      vendor: vendorId,
      booth: boothId,
      status: { $in: ["pending", "approved"] },
    });

    if (existingApplication) {
      return res.status(409).json({
        message:
          "You already have a pending or approved food delivery application for this booth.",
      });
    }

    // --- HANDLE IMAGES ---
    // 1. Service Image (Required)
    if (!req.files || !req.files['serviceImage'] || req.files['serviceImage'].length === 0) {
        return res.status(400).json({ message: "Service Image is required." });
    }
    const serviceImageFile = req.files['serviceImage'][0];
    const b64Service = `data:${serviceImageFile.mimetype};base64,${serviceImageFile.buffer.toString('base64')}`;
    const serviceUploadResult = await cloudinary.uploader.upload(b64Service, { folder: "food-delivery-service" });
    const serviceImageUrl = serviceUploadResult.secure_url;

    // 2. Menu Item Images
    const menuItemFiles = req.files['menuItemImages'] || [];
    const itemsWithImages = menuItems.filter(item => item.hasImage);
    
    if (menuItemFiles.length !== itemsWithImages.length) {
        return res.status(400).json({ message: "Mismatch between menu items marked with images and uploaded files." });
    }

    // Upload menu images to Cloudinary
    const uploadPromises = menuItemFiles.map(file => {
        const b64 = `data:${file.mimetype};base64,${file.buffer.toString('base64')}`;
        return cloudinary.uploader.upload(b64, { folder: "menu-items" });
    });

    const uploadResults = await Promise.all(uploadPromises);

    // Assign image URLs to menu items
    let fileIndex = 0;
    const DEFAULT_FOOD_IMAGE = "https://placehold.co/600x400?text=No+Image"; // Standard empty image

    menuItems.forEach((item, index) => {
        if (item.hasImage) {
            if (uploadResults[fileIndex]) {
                item.image = uploadResults[fileIndex].secure_url;
                fileIndex++;
            }
        } else {
            item.image = DEFAULT_FOOD_IMAGE;
        }
    });

    // Populate boothEvent in case it's linked to an event
    await boothApp.populate('boothEvent');

    const weeks = parseInt(boothApp.duration) || 1;
    
    // Determine Start Date
    // If it's an event booth, use event start date. Otherwise (standalone), use application date.
    const startDate = boothApp.boothEvent ? new Date(boothApp.boothEvent.startDate) : new Date(boothApp.appliedAt);

    // Determine End Date
    let endDate;
    if (boothApp.boothEvent && boothApp.boothEvent.endDate) {
      endDate = new Date(boothApp.boothEvent.endDate);
    } else {
      endDate = new Date(startDate);
      endDate.setDate(startDate.getDate() + (weeks * 7));
    }

    // Calculate Remaining Days
    const now = new Date();
    const diffTime = endDate - now;
    const remainingDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

    // Ensure non-negative fee
    const effectiveDays = remainingDays > 0 ? remainingDays : 0;
    const APPLICATION_FEE = effectiveDays * 150;

    const newApplication = new FoodDeliveryApplication({
      vendor: vendorId,
      booth: boothId,
      serviceName,
      serviceImage: serviceImageUrl,
      status: "pending",
      menuItems,
      deliveryHours,
      contactNumber,
      payment: {
        fee: APPLICATION_FEE,
        status: "pending",
      },
    });

    await newApplication.save();

    res.status(201).json(newApplication);
  } catch (error) {
    console.error("Error in applyForFoodDelivery:", error);
    res.status(500).json({ message: "Server error" });
  }
};

export const getFoodDeliveryStatus = async (req, res) => {
  try {
    const vendorId = req.user._id;

    const applications = await FoodDeliveryApplication.find({
      vendor: vendorId,
      status: { $ne: 'cancelled' }
    })
    .populate({
      path: 'booth',
      select: 'location duration boothSize' 
    })
    .sort({ createdAt: -1 });

    res.status(200).json(applications);
  } catch (error) {
    console.error("Error in getFoodDeliveryStatus:", error);
    res.status(500).json({ message: "Server error" });
  }
};

export const cancelFoodDelivery = async (req, res) => {
  try {
    const vendorId = req.user._id;
    const { id } = req.query;

    const query = {
      vendor: vendorId,
    };

    if (id) {
      query._id = id;
    } else {
      query.status = { $in: ["pending", "approved"] };
    }

    const application = await FoodDeliveryApplication.findOne(query);

    if (!application) {
      return res
        .status(404)
        .json({ message: "No active application found to cancel." });
    }

    await FoodDeliveryApplication.findByIdAndDelete(application._id);
    
    // Also remove any active carts associated with this vendor application/booth
    // The cart schema connects via 'vendorId' which refers to the FoodDeliveryApplication (based on Cart.js line 14)
    await Cart.deleteMany({ vendorId: application._id });

    res.status(200).json({ message: "Application removed successfully." });
  } catch (error) {
    console.error("Error in cancelFoodDelivery:", error);
    res.status(500).json({ message: "Server error" });
  }
};

export const getAllApplications = async (req, res) => {
  try {
    const { status } = req.query;
    const filter = status ? { status, status: { $ne: 'cancelled' } } : { status: { $ne: 'cancelled' } };

    const applications = await FoodDeliveryApplication.find(filter)
      .populate("vendor", "name email vendorProfile firstName lastName") // Added vendorProfile and name fields
      .populate("booth", "location boothSize duration") // Populate booth details
      .sort({ createdAt: -1 });

    res.status(200).json(applications);
  } catch (error) {
    console.error("Error in getAllApplications:", error);
    res.status(500).json({ message: "Server error" });
  }
};

export const updateApplicationStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status, rejectionReason } = req.body;

    // Validate status
    if (!["approved", "rejected"].includes(status)) {
      return res.status(400).json({ message: "Invalid status update." });
    }

    const application = await FoodDeliveryApplication.findById(id);

    if (!application) {
      return res.status(404).json({ message: "Application not found." });
    }

    application.status = status;
    if (status === "approved") {
      application.approvedAt = new Date();
    } else if (status === "rejected") {
      application.rejectionReason = rejectionReason;
    }

    await application.save();

    res.status(200).json(application);
  } catch (error) {
    console.error("Error in updateApplicationStatus:", error);
    res.status(500).json({ message: "Server error" });
  }
};

export const payForFoodDelivery = async (req, res) => {
  try {
    const vendorId = req.user._id;
    const { applicationId } = req.body;

    const application = await FoodDeliveryApplication.findById(applicationId);
    if (!application) {
      return res.status(404).json({ message: "Application not found." });
    }

    if (application.vendor.toString() !== vendorId.toString()) {
      return res.status(403).json({ message: "Unauthorized." });
    }

    if (application.payment.status === 'paid') {
      return res.status(400).json({ message: "Application is already paid." });
    }

    const wallet = await Wallet.findOne({ user: vendorId });
    if (!wallet) {
      return res.status(404).json({ message: "Wallet not found." });
    }

    const fee = application.payment.fee;
    if (wallet.balance < fee) {
      return res.status(400).json({ message: "Insufficient funds." });
    }

    // Deduct funds
    wallet.balance -= fee;
    await wallet.save();

    // Create transaction
    const transaction = new Transaction({
      wallet: wallet._id,
      amount: fee,
      type: 'payment',
      status: 'completed',
      description: 'Payment for Food Delivery Service',
      reference: application._id,
      referenceModel: 'FoodDeliveryApplication' 
    });
    await transaction.save();

    // Update application
    application.payment.status = 'paid';
    application.payment.paidAt = new Date();
    await application.save();

    res.status(200).json({ message: "Payment successful!", application });
  } catch (error) {
    console.error("Error in payForFoodDelivery:", error);
    res.status(500).json({ message: "Server error" });
  }
};

export const getApprovedApplications = async (req, res) => {
  try {
    const applications = await FoodDeliveryApplication.find({
      status: "approved",
    })
    .populate("vendor", "name firstName lastName vendorProfile email")
    .populate("booth", "location");

    res.status(200).json(applications);
  } catch (error) {
    console.error("Error in getApprovedApplications:", error);
    res.status(500).json({ message: "Server error" });
  }
};

export const getApplicationById = async (req, res) => {
  try {
    const { id } = req.params;
    const application = await FoodDeliveryApplication.findById(id)
      .populate("vendor", "name firstName lastName vendorProfile email")
      .populate("booth", "location");

    if (!application) {
      return res.status(404).json({ message: "Vendor not found" });
    }

    res.status(200).json(application);
  } catch (error) {
    console.error("Error in getApplicationById:", error);
    res.status(500).json({ message: "Server error" });
  }
};

export const addMenuItem = async (req, res) => {
  try {
    const { id } = req.params;
    const vendorId = req.user._id;
    const { name, description, price } = req.body;

    const application = await FoodDeliveryApplication.findOne({ _id: id, vendor: vendorId });
    if (!application) {
      return res.status(404).json({ message: "Application not found or unauthorized." });
    }

    if (!name || !description || !price) {
      return res.status(400).json({ message: "Name, description, and price are required." });
    }

    let imageUrl = "https://placehold.co/600x400?text=No+Image";
    if (req.file) {
        const b64 = `data:${req.file.mimetype};base64,${req.file.buffer.toString('base64')}`;
        const uploadResult = await cloudinary.uploader.upload(b64, { folder: "menu-items" });
        imageUrl = uploadResult.secure_url;
    }

    const newItem = {
      name,
      description,
      price: Number(price),
      image: imageUrl,
      available: true
    };

    application.menuItems.push(newItem);
    await application.save();

    res.status(200).json(application);
  } catch (error) {
    console.error("Error in addMenuItem:", error);
    res.status(500).json({ message: "Server error" });
  }
};

export const removeMenuItem = async (req, res) => {
  try {
    const { id, itemId } = req.params;
    const vendorId = req.user._id;

    const application = await FoodDeliveryApplication.findOne({ _id: id, vendor: vendorId });
    if (!application) {
      return res.status(404).json({ message: "Application not found or unauthorized." });
    }

    application.menuItems = application.menuItems.filter(item => item._id.toString() !== itemId);
    await application.save();

    res.status(200).json(application);
  } catch (error) {
    console.error("Error in removeMenuItem:", error);
    res.status(500).json({ message: "Server error" });
  }
};

export const toggleMenuItemAvailability = async (req, res) => {
  try {
    const { id, itemId } = req.params;
    const vendorId = req.user._id;

    const application = await FoodDeliveryApplication.findOne({ _id: id, vendor: vendorId });
    if (!application) {
      return res.status(404).json({ message: "Application not found or unauthorized." });
    }

    const item = application.menuItems.id(itemId);
    if (!item) {
      return res.status(404).json({ message: "Menu item not found." });
    }

    item.available = item.available === false ? true : false;
    await application.save();

    res.status(200).json(application);
  } catch (error) {
    console.error("Error in toggleMenuItemAvailability:", error);
    res.status(500).json({ message: "Server error" });
  }
};
