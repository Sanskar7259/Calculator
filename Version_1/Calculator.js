const els = CalcCore.getElements();
const { degToggle, toggleBtn, sciArea, historyContainer, historyList } = els;

let expr = '';
let useDegrees = false;
let history = [];

// Render display
function render() { CalcCore.renderDisplay(els, expr); }

// Append token
function appendToken(token){ expr+=token; render(); }

// Clear all
function clearAll(){ expr=''; render(); }

// Backspace
function backspace(){ expr=expr.slice(0,-1); render(); }

// Compute
function compute(){
    if(!expr) return;
    try{
        const result = CalcCore.evaluate(expr, useDegrees);
        history.push(expr + ' = ' + result);
        updateHistory();
        expr = result.toString();
        render();
    }catch{ expr='Error'; render(); }
}

// Toggle scientific keys visibility
toggleBtn.addEventListener('click', ()=>{
    sciArea.style.display = 'grid';
    sciArea.classList.toggle('active');
    if(sciArea.classList.contains('active')){
        sciArea.style.maxHeight = sciArea.scrollHeight + 'px';
        sciArea.style.opacity = 1;
    } else {
        sciArea.style.maxHeight = '0px';
        sciArea.style.opacity = 0;
    }
});

// Degrees toggle
degToggle.addEventListener('change', e => useDegrees = e.target.checked);

// Update history
function updateHistory(){
    historyContainer.style.display = 'block';
    CalcCore.renderHistoryList(historyList, history);
}

// Button clicks
document.addEventListener('click', e=>{
    const btn = e.target.closest('button');
    if(!btn) return;
    const value = btn.dataset.value;
    const action = btn.dataset.action;
    if(value){ appendToken(value); return; }

    const token = CalcCore.tokenForAction(action);
    if(token){ appendToken(token); return; }

    switch(action){
        case 'clear': clearAll(); break;
        case 'back': backspace(); break;
        case 'equals': compute(); break;
        case 'history': historyContainer.style.display = historyContainer.style.display==='block'?'none':'block'; break;
    }
});

CalcCore.bindKeyboard({ appendToken, compute, backspace, clearAll });

render();
