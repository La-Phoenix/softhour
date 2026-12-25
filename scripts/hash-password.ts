import { hashPassword } from "../src/lib/password";
const pw = process.argv[2];
if (!pw || pw.length < 10) { console.error('Usage: npm run admin:hash -- "a password of 10+ characters"'); process.exit(1); }
console.log("Add this to your environment:\nADMIN_PASSWORD_HASH=" + hashPassword(pw));
