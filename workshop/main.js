/* placeholder shell: close posts to the parent as the plan does */
document.getElementById('closeX').addEventListener('click',()=>{if(parent!==window){try{parent.postMessage({brandiShow:'close'},location.origin);return;}catch(_){}}location.href='brandi.html';});
