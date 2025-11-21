import LoyaltyProgramApplication from '../models/LoyaltyProgramApplication.js';
import Notification from '../models/Notification.js';

const SUPPORTED_DECISIONS = ['approve', 'reject'];
const STUDENT_COMMUNITY_ROLES = Object.freeze(['student', 'staff', 'ta', 'professor']);

const resolveVendorName = (vendorDoc) => {
  if (!vendorDoc) return 'Vendor';
  return (
    vendorDoc?.vendorProfile?.companyName ||
    `${vendorDoc?.firstName || ''} ${vendorDoc?.lastName || ''}`.trim() ||
    vendorDoc?.email ||
    'Vendor'
  );
};

export const getLoyaltyProgramApplications = async (req, res, next) => {
  try {
    const { status } = req.query;

    const filter = {};
    if (status) {
      const statuses = status
        .split(',')
        .map((s) => s.trim().toLowerCase())
        .filter(Boolean);

      if (statuses.length > 0) {
        filter.status = statuses.length === 1 ? statuses[0] : { $in: statuses };
      }
    }

    const applications = await LoyaltyProgramApplication.find(filter)
      .populate('vendor', 'firstName lastName email vendorProfile.companyName')
      .populate('reviewedBy', 'firstName lastName email role')
      .sort({ appliedAt: -1 });

    res.status(200).json({
      message: 'Loyalty program applications fetched successfully',
      total: applications.length,
      applications,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Get all approved loyalty program partners (public view for GUC members)
 * GET /api/users/loyalty-program/partners
 */
export const getLoyaltyProgramPartners = async (req, res, next) => {
  try {
    const partners = await LoyaltyProgramApplication.find({ status: 'approved' })
      .populate('vendor', 'vendorProfile.companyName vendorProfile.logoUrl')
      .sort({ approvedAt: -1 });

    const partnersList = partners.map(partner => ({
      id: partner._id,
      vendorName: partner.vendor?.vendorProfile?.companyName || 'Vendor',
      vendorLogo: partner.vendor?.vendorProfile?.logoUrl || null,
      discountRate: partner.discountRate,
      promoCode: partner.promoCode,
      termsAndConditions: partner.termsAndConditions,
      approvedAt: partner.approvedAt
    }));

    res.status(200).json({
      message: 'Loyalty program partners fetched successfully',
      total: partnersList.length,
      partners: partnersList,
    });
  } catch (error) {
    next(error);
  }
};

export const reviewLoyaltyProgramApplication = async (req, res, next) => {
  try {
    const { applicationId } = req.params;
    const { decision, rejectionReason } = req.body;

    if (!SUPPORTED_DECISIONS.includes(decision)) {
      return res.status(400).json({
        message: "Decision must be either 'approve' or 'reject'.",
      });
    }

    const application = await LoyaltyProgramApplication.findById(applicationId)
      .populate('vendor', 'firstName lastName email vendorProfile.companyName');

    if (!application) {
      return res.status(404).json({ message: 'Application not found.' });
    }

    if (application.status === 'cancelled') {
      return res.status(400).json({
        message: 'This application was cancelled by the vendor and cannot be reviewed.',
      });
    }

    if (decision === 'approve' && application.status === 'approved') {
      return res.status(400).json({
        message: 'This application is already approved.',
      });
    }

    if (decision === 'reject' && application.status === 'rejected') {
      return res.status(400).json({
        message: 'This application is already rejected.',
      });
    }

    const now = new Date();
    application.reviewedBy = req.user._id;
    application.reviewedAt = now;

    if (decision === 'approve') {
      application.status = 'approved';
      application.approvedAt = now;
      application.rejectionReason = undefined;

      await application.save();

      const vendorName = resolveVendorName(application.vendor);

      await Notification.create({
        isBroadcast: true,
        targetRoles: ['student', 'staff', 'ta', 'professor'], // Only student, staff, ta, professor - NOT admin or events_office
        type: 'loyalty_partner_added',
        title: 'New Loyalty Program Partner',
        message: `${vendorName} just joined the GUC Loyalty Program and is offering ${application.discountRate}% off with promo code ${application.promoCode}.`,
        data: {
          applicationId: application._id,
          vendorId: application.vendor?._id,
          vendorName,
          discountRate: application.discountRate,
          promoCode: application.promoCode,
        },
        readBy: [],
      });
    } else {
      if (!rejectionReason || !rejectionReason.trim()) {
        return res.status(400).json({
          message: 'Rejection reason is required when rejecting an application.',
        });
      }

      application.status = 'rejected';
      application.rejectionReason = rejectionReason.trim();
      application.approvedAt = undefined;

      await application.save();
    }

    res.status(200).json({
      message:
        decision === 'approve'
          ? 'Application approved successfully.'
          : 'Application rejected successfully.',
      application,
    });
  } catch (error) {
    next(error);
  }
};

