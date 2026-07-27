const calcCard = document.querySelector('.calculator');
const expressionEl = document.getElementById('expression');
const resultEl = document.getElementById('result');
const degToggle = document.getElementById('degToggle');
const toggleBtn = document.getElementById('openSci');
const sciArea = document.querySelector('.sci-area');
const historyContainer = document.getElementById('historyContainer');
const historyList = document.getElementById('historyList');

// Fail fast with a clear error if the markup is missing required elements,
// instead of throwing an opaque null-reference error later.
const requiredElements = { expressionEl, resultEl, degToggle, toggleBtn, sciArea, historyContainer, historyList };
const missingElements = Object.keys(requiredElements).filter(key => !requiredElements[key]);
if(missingElements.length){
    throw new Error('Calculator cannot start, missing required DOM elements: ' + missingElements.join(', '));
}

let expr = '';
let useDegrees = false;
let history = [];

// Render display
function render() {
    expressionEl.textContent = expr || '\u00A0';
    resultEl.textContent = expr ? expr : '0';
}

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
        let normalized = expr.replace(/\^/g,'**')
                             .replace(/\bpi\b/gi, Math.PI)
                             .replace(/\be\b/gi, Math.E)
                             .replace(/√/g,'Math.sqrt')
                             .replace(/\bln\(/gi,'Math.log(')
                             .replace(/\blog\(/gi,'Math.log10(')
                             .replace(/\bsin\(/gi,'Math.sin(')
                             .replace(/\bcos\(/gi,'Math.cos(')
                             .replace(/\btan\(/gi,'Math.tan(');
        if(useDegrees){
            normalized = normalized.replace(/Math\.sin\(([^)]+)\)/gi,'Math.sin(($1)*Math.PI/180)');
            normalized = normalized.replace(/Math\.cos\(([^)]+)\)/gi,'Math.cos(($1)*Math.PI/180)');
            normalized = normalized.replace(/Math\.tan\(([^)]+)\)/gi,'Math.tan(($1)*Math.PI/180)');
        }
        const result = Function('"use strict";return ('+normalized+')')();
        if(typeof result !== 'number' || !Number.isFinite(result)){
            throw new RangeError('Result is not a finite number: ' + result);
        }
        history.push(expr + ' = ' + result);
        updateHistory();
        expr = result.toString();
        render();
    }catch(err){
        console.error('Calculator failed to evaluate expression:', expr, err);
        expr='Error';
        render();
    }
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
    historyList.innerHTML = history.map(h => `<li>${h}</li>`).join('');
}

// Button clicks
document.addEventListener('click', e=>{
    const btn = e.target.closest('button');
    if(!btn) return;
    const value = btn.dataset.value;
    const action = btn.dataset.action;
    if(value){ appendToken(value); return; }

    switch(action){
        case 'clear': clearAll(); break;
        case 'back': backspace(); break;
        case 'equals': compute(); break;
        case 'history': historyContainer.style.display = historyContainer.style.display==='block'?'none':'block'; break;
        case 'pi': appendToken('pi'); break;
        case 'e': appendToken('e'); break;
        case 'sqrt': appendToken('√('); break;
        case 'pow2': appendToken('**2'); break;
        case 'pow3': appendToken('**3'); break;
        case 'pow': appendToken('^'); break;
        case 'ln': appendToken('ln('); break;
        case 'log': appendToken('log('); break;
        case 'sin': appendToken('sin('); break;
        case 'cos': appendToken('cos('); break;
        case 'tan': appendToken('tan('); break;
        case 'inv': appendToken('(1/('); break;
    }
});

// Keyboard support
window.addEventListener('keydown', e=>{
    const key=e.key;
    if((key>='0' && key<='9')||key=='.') appendToken(key);
    else if('+-*/^()'.includes(key)) appendToken(key);
    else if(key=='%') appendToken('%');
    else if(key=='Enter') compute();
    else if(key=='Backspace') backspace();
    else if(key=='Escape') clearAll();
});

render();
