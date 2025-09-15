import { admin } from "../../firebase/admin";

/**
 * Create a user profile in Firestore after successful signup
 * @param uid Firebase Auth user ID
 * @param businessName Business name
 * @param domain Company domain
 * @param email User email
 * @param businessCategory Business category (e.g., "mechanic")
 * @param businessLocation Business location type ("mobile" or "shop")
 * @param physicalAddress Physical address (required if businessLocation is "shop")
 * @param hourlyRate Hourly rate for the mechanic
 */
export const createUserProfile = async (
  uid: string,
  businessName: string,
  domain: string,
  email: string,
  businessCategory: string = "mechanic",
  businessLocation: string = "mobile",
  physicalAddress: string = "",
  hourlyRate: number = 0
 ) => {
  console.log("Creating user profile with:", {
    uid,
    businessName,
    domain,
    email,
    businessCategory,
    businessLocation,
    physicalAddress,
    hourlyRate
  });

  if (!uid) {
    throw new Error("UID is required and cannot be undefined");
  }

  const db = admin.firestore();

  const companyData = {
    name: businessName,
    domain,
    email,
    employees: [uid],
    serviceType: businessLocation.charAt(0).toUpperCase() + businessLocation.slice(1), // "Mobile" or "Shop"
    businessCategory,
    physicalAddress: businessLocation.toLowerCase() === "shop" ? physicalAddress : "",
    createdAt: admin.firestore.FieldValue.serverTimestamp(),
  };

  console.log("Company data to be saved:", companyData);

  const companyRef = db.collection("Company").doc();
  await companyRef.set(companyData);  const mechanicRef = db.collection("Mechanic").doc(uid);
  await mechanicRef.set({
    email,
    role: "owner",
    companyId: companyRef.id,
    connectedSources: [],
    assignedWorkOrders: [],
    hourlyRate: hourlyRate,
    createdAt: admin.firestore.FieldValue.serverTimestamp(),
  });

  return { companyId: companyRef.id, mechanicId: uid };
};
