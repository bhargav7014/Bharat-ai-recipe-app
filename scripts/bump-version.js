const fs = require("fs");
const path = require("path");

const type = process.argv[2] || "patch";
const versionFile = path.join(__dirname, "..", "src", "constants", "version.js");
const content = fs.readFileSync(versionFile, "utf8");
const match = content.match(/APP_VERSION\s*=\s*"(\d+)\.(\d+)\.(\d+)"/);

if (!match) {
  console.error("Could not parse APP_VERSION in src/constants/version.js");
  process.exit(1);
}

let major = parseInt(match[1], 10);
let minor = parseInt(match[2], 10);
let patch = parseInt(match[3], 10);

if (type === "major") {
  major += 1;
  minor = 0;
  patch = 0;
} else if (type === "minor") {
  if (minor >= 9) {
    major += 1;
    minor = 0;
  } else {
    minor += 1;
  }
  patch = 0;
} else {
  patch += 1;
}

const nextVersion = `${major}.${minor}.${patch}`;
fs.writeFileSync(versionFile, `export const APP_VERSION = "${nextVersion}";\n`);
console.log(`Updated APP_VERSION: ${match[1]}.${match[2]}.${match[3]} -> ${nextVersion}`);
