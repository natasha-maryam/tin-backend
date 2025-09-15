// src/testFirebase.ts
import { db } from "./admin";

async function test() {
  const ref = await db.collection("test").add({ hello: "world" });
  console.log("Inserted document ID:", ref.id);

  const snapshot = await db.collection("test").get();
  snapshot.forEach(doc => console.log(doc.id, doc.data()));
}

test();
