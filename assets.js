// Start a bounded number of reads and retry only the individual asset that
// failed. A temporarily unavailable image should not discard the other rigs.
let count=0;
const pending=[];
export async function loadAsset(read) {
  if(count<5) count++;
  else await new Promise(resolve=>pending.push(resolve));
  try {
    for(let attempt=0;;attempt++){
      try { return await read(); }
      catch(error) {
        if(attempt>=3) throw error;
        await new Promise(resolve=>setTimeout(resolve,350*3**attempt));
      }
    }
  } finally {
    if(pending.length)pending.shift()();
    else count--;
  }
}
