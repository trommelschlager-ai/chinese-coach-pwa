// Run locally in a trusted terminal. Never commit the generated SQL or code.
import {randomBytes,createHash,randomUUID} from "node:crypto";
const code=randomBytes(32).toString("hex");
const digest=createHash("sha256").update(code).digest("hex");
const now=Math.floor(Date.now()/1000);
const id=randomUUID();
console.log("Private reusable access code (valid for 7 days): "+code);
console.log("Run privately in the D1 console, do not commit:");
console.log("INSERT INTO grants(id,code_hash,code_expires,access_expires) VALUES ('"+id+"','"+digest+"',"+(now+7*86400)+","+(now+7*86400)+");");
console.log("Grant ID for revocation: "+id);
