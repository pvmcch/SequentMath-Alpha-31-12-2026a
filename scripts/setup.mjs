import fs from 'node:fs';import crypto from 'node:crypto';
if(fs.existsSync('.env'))throw Error('.env already exists; refusing to overwrite keys');
const keys=Object.fromEntries(['elena','kenji','amara','tomas'].map(id=>[id,crypto.randomBytes(24).toString('hex')]));
fs.writeFileSync('.env',`SEQUENT_ACCESS_KEYS='${JSON.stringify(keys)}'\nSEQUENT_LEDGER_KEY=${crypto.randomBytes(32).toString('hex')}\nSESSION_SECRET=${crypto.randomBytes(32).toString('hex')}\nHOST=127.0.0.1\n`,{mode:0o600,flag:'wx'});console.log('Local credentials (keep private):',keys);
