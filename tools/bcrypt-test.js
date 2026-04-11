const bcrypt = require("bcrypt");

async function testBcrypt() {
    const password = "P@ssw0rd";

    const hash = await bcrypt.hash(password, 10);

    console.log("🔐 ORIGINAL:", password);
    console.log("🧬 HASH:", hash);

    const match = await bcrypt.compare(password, hash);
    console.log("✅ MATCH:", match);
}

// run only once when server starts
testBcrypt();
