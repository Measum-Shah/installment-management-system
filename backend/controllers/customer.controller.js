import Customer from "../models/Customer.js";
import Account from "../models/Account.js";
import { uploadToCloudinary } from "../utils/cloudinaryUpload.js";
import { success, error, getClientIp, writeAudit } from "../utils/helpers.js";

export async function listCustomers(req, res) {
  try {
    const { search = "", status, page = 1, limit = 10 } = req.query;
    const query = { isDeleted: false };

    if (status) query.status = status;
    if (search) {
      query.$or = [
        { fullName: { $regex: search, $options: "i" } },
        { cnic: { $regex: search, $options: "i" } },
        { phone: { $regex: search, $options: "i" } },
        { customerId: { $regex: search, $options: "i" } },
      ];
    }

    const pageNum = Math.max(1, parseInt(page) || 1);
    const limitNum = Math.max(1, parseInt(limit) || 10);
    const skip = (pageNum - 1) * limitNum;

    const [customers, total] = await Promise.all([
      Customer.find(query).sort({ createdAt: -1 }).skip(skip).limit(limitNum),
      Customer.countDocuments(query),
    ]);

    return success(res, {
      customers,
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        pages: Math.ceil(total / limitNum) || 1,
      },
    });
  } catch (err) {
    return error(res, "Failed to fetch customers", 500, err);
  }
}

export async function getCustomer(req, res) {
  try {
    const customer = await Customer.findOne({
      _id: req.params.id,
      isDeleted: false,
    });
    if (!customer) return error(res, "Customer not found", 404);
    return success(res, customer);
  } catch (err) {
    return error(res, "Failed to fetch customer", 500, err);
  }
}

export async function createCustomer(req, res) {
  try {
    const data = { ...req.body };

    if (data.dob) data.dob = new Date(data.dob);

    if (req.files?.cnicFront?.[0]) {
      data.cnicFrontUrl = await uploadToCloudinary(req.files.cnicFront[0].buffer, "cnic");
    }
    if (req.files?.cnicBack?.[0]) {
      data.cnicBackUrl = await uploadToCloudinary(req.files.cnicBack[0].buffer, "cnic");
    }
    if (req.files?.photo?.[0]) {
      data.photoUrl = await uploadToCloudinary(req.files.photo[0].buffer, "photos");
    }

    const customer = await Customer.create(data);

    await writeAudit({
      userId: req.user._id,
      action: "CREATE",
      module: "Customers",
      details: `Created customer ${customer.customerId}`,
      ipAddress: getClientIp(req),
    });

    return success(res, customer, "Customer created", 201);
  } catch (err) {
    console.error("CREATE CUSTOMER ERROR:", err);
    if (err.code === 11000) return error(res, "CNIC or customer ID already exists", 400, err);
    if (err.name === "ValidationError") return error(res, err.message, 400, err);
    return error(res, "Failed to create customer", 500, err);
  }
}

export async function updateCustomer(req, res) {
  try {
    const customer = await Customer.findOne({
      _id: req.params.id,
      isDeleted: false,
    });
    if (!customer) return error(res, "Customer not found", 404);

    const fields = [
      "fullName", "fatherName", "cnic", "gender", "phone", "phone2", "address", "city", "status",
    ];
    fields.forEach((field) => {
      if (req.body[field] !== undefined) customer[field] = req.body[field];
    });
    if (req.body.dob) customer.dob = new Date(req.body.dob);

    if (req.files?.cnicFront?.[0]) {
      customer.cnicFrontUrl = await uploadToCloudinary(req.files.cnicFront[0].buffer, "cnic");
    }
    if (req.files?.cnicBack?.[0]) {
      customer.cnicBackUrl = await uploadToCloudinary(req.files.cnicBack[0].buffer, "cnic");
    }
    if (req.files?.photo?.[0]) {
      customer.photoUrl = await uploadToCloudinary(req.files.photo[0].buffer, "photos");
    }

    await customer.save();

    await writeAudit({
      userId: req.user._id,
      action: "UPDATE",
      module: "Customers",
      details: `Updated customer ${customer.customerId}`,
      ipAddress: getClientIp(req),
    });

    return success(res, customer, "Customer updated");
  } catch (err) {
    return error(res, "Failed to update customer", 500, err);
  }
}

export async function deleteCustomer(req, res) {
  try {
    const customer = await Customer.findOne({
      _id: req.params.id,
      isDeleted: false,
    });
    if (!customer) return error(res, "Customer not found", 404);

    const hasActiveAccount = await Account.exists({ customer: customer._id, status: "active" });
    if (hasActiveAccount) {
      return error(res, "Cannot delete a customer with active installment accounts.", 400);
    }

    customer.isDeleted = true;
    customer.status = "completed";
    await customer.save();

    await writeAudit({
      userId: req.user._id,
      action: "DELETE",
      module: "Customers",
      details: `Soft deleted customer ${customer.customerId}`,
      ipAddress: getClientIp(req),
    });

    return success(res, null, "Customer deleted");
  } catch (err) {
    return error(res, "Failed to delete customer", 500, err);
  }
}

export async function searchCustomers(req, res) {
  try {
    const { q = "" } = req.query;
    if (!q.trim()) return success(res, []);

    const customers = await Customer.find({
      isDeleted: false,
      $or: [
        { fullName: { $regex: q, $options: "i" } },
        { cnic: { $regex: q, $options: "i" } },
        { phone: { $regex: q, $options: "i" } },
        { customerId: { $regex: q, $options: "i" } },
      ],
    })
      .limit(20)
      .select("customerId fullName cnic phone status");

    return success(res, customers);
  } catch (err) {
    return error(res, "Search failed", 500, err);
  }
}

export async function globalSearch(req, res) {
  try {
    const { q = "" } = req.query;
    if (!q.trim()) return error(res, "Search query required", 400);

    // FIX 1: Try account lookup first by accountNumber (exact),
    // then customer lookup. This avoids the old flow where a
    // customer match blocked the account-number search path.
    let customer = null;
    let accounts = [];
    let payments = [];

    // --- Try to find by account number first ---
    const accountByNumber = await Account.findOne({ accountNumber: q })
      .populate("customer")
      .populate("guarantor")
      .populate("plan");

    if (accountByNumber && !accountByNumber.customer?.isDeleted) {
      // FIX 2: When found by account number, use that account's customer
      customer = accountByNumber.customer;
    } else {
      // --- Otherwise find the customer by name/cnic/phone/customerId ---
      customer = await Customer.findOne({
        isDeleted: false,
        $or: [
          { fullName: { $regex: q, $options: "i" } },
          { cnic: q },
          { phone: q },
          { customerId: q },
        ],
      });
    }

    // FIX 3: Fetch ALL accounts for this customer (not just active),
    // populated with guarantor and plan so the frontend can display them.
    if (customer) {
      accounts = await Account.find({ customer: customer._id })
        .populate("guarantor")
        .populate("plan")
        .sort({ createdAt: -1 });
    } else if (accountByNumber && !accountByNumber.customer?.isDeleted) {
      // Customer was deleted — still return the account if it was the direct hit
      accounts = [accountByNumber];
    }

    // FIX 4: Payments — guard so we only query if we have a real customer _id
    const customerId = customer?._id || accountByNumber?.customer?._id;
    if (customerId) {
      const Payment = (await import("../models/Payment.js")).default;
      payments = await Payment.find({ customer: customerId })
        .sort({ paymentDate: -1 })
        .limit(10);
    }

    // FIX 5: Guarantor — pull from the most recent account, not just accounts[0]
    // (accounts[0] is already sorted by createdAt desc so this is the latest)
    const guarantor = accounts[0]?.guarantor || null;

    return success(res, {
      customer: customer || null,
      accounts,
      payments,
      guarantor,
    });
  } catch (err) {
    return error(res, "Global search failed", 500, err);
  }
}