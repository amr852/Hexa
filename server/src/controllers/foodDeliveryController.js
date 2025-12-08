import FoodDeliveryApplication from "../models/FoodDeliveryApplication.js";
import VendorApplication from "../models/vendorApplication.js";

export const applyForFoodDelivery = async (req, res) => {
  try {
    const vendorId = req.user._id;



    const { menuUrl, deliveryHours, contactNumber, boothId } = req.body;

    if (!menuUrl || !deliveryHours || !contactNumber || !boothId) {
      return res
        .status(400)
        .json({ message: "Please provide all required fields, including a valid booth." });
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

    const weeks = parseInt(boothApp.duration) || 1;
    const days = weeks * 7;
    const APPLICATION_FEE = days * 150;

    const newApplication = new FoodDeliveryApplication({
      vendor: vendorId,
      booth: boothId,
      status: "pending",
      menuUrl,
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
