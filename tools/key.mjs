import {manage} from '../src/credentials.js';
try{
 if(process.argv.length!==3)throw Error('Use node tools/key.mjs set or remove. Never include a key in the command.');
 const action=process.argv[2];
 manage(action);
 console.log(action==='set'?'Saved for this OS account.':'Removed local credential. Revoke it separately at USPTO if needed.');
 if(process.env.USPTO_API_KEY)console.log('USPTO_API_KEY is still set and takes precedence.');
}catch(e){console.error(e.message);process.exitCode=1}
