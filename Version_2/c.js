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

let memory = 0;           // M memory
let gtTotal = 0;          // Grand total accumulator
let lastWasResult = false; // flag to clear on next numeric entry
let muMode = false;       // awaiting percent for MU
let muBase = null;        // stored base for MU

// Render display
function render() {
    expressionEl.textContent = expr || '\u00A0';
    resultEl.textContent = expr ? expr : '0';
}

// Append token (digits/operators)
// If the last action was result and user types a digit or '.' -> start new expr
function appendToken(token){
    if(lastWasResult && (/^[0-9.]$/.test(token))) {
        expr = '';
        lastWasResult = false;
    }
    expr += token;
    render();
}

// Clear all
function clearAll(){ expr=''; muMode=false; muBase=null; lastWasResult=false; render(); }

// Clear Entry (CE): remove last number token
function clearEntry(){
    if(expr === 'Error') { expr=''; render(); return; }
    // Remove trailing number or parentheses group
    // Remove whitespace first
    expr = expr.trim();
    // Regex: remove last number (with decimal) or last parenthesis-block or function-call
    if(/[\d.)]$/.test(expr)) {
        // If ends with ')', remove until matching '('
        if(expr.endsWith(')')) {
            let i = expr.length -1;
            let depth = 0;
            for(; i>=0; i--){
                if(expr[i] === ')') depth++;
                else if(expr[i] === '(') {
                    depth--;
                    if(depth === 0) { i--; break; }
                }
            }
            expr = expr.slice(0, Math.max(0,i+1));
        } else {
            // remove trailing number
            expr = expr.replace(/([+\-*/^%]?)\s*([0-9.]*)$/, '$1');
        }
    } else {
        // otherwise just clear whole expression
        expr = '';
    }
    render();
}

// Backspace
function backspace(){ expr=expr.slice(0,-1); render(); }

// Toggle sign of last number
function toggleSign(){
    if(!expr) return;
    // If the expression is just a number:
    if(/^-?\d+(\.\d+)?$/.test(expr)) {
        expr = (parseFloat(expr) * -1).toString();
        render();
        return;
    }
    // Replace last number with its negation
    expr = expr.replace(/(-?\d+(\.\d+)?)(?!.*\d)/, function(match){
        const val = parseFloat(match);
        // if previous char is operator and is '-' representing negative, handle parentheses
        if(val === 0) return match; // keep zero as 0
        // Put negative numbers in parentheses for clarity
        return '(' + (val * -1) + ')';
    });
    render();
}

// Compute (equals)
function compute(){
    if(!expr) return;
    try{
        // If MU mode awaiting percent: compute muBase * (1 + percent/100)
        if(muMode){
            const percent = parseFloat(expr);
            if(isNaN(percent) || muBase === null){
                expr = 'Error';
                render();
                muMode = false;
                muBase = null;
                return;
            }
            const res = muBase * (1 + percent/100);
            if(!Number.isFinite(res)){
                expr = 'Error';
                render();
                muMode = false;
                muBase = null;
                return;
            }
            addToHistory(`${muBase} MU ${percent}% = ${res}`);
            gtTotal += Number(res);
            expr = res.toString();
            muMode = false;
            muBase = null;
            lastWasResult = true;
            render();
            return;
        }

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
        // push to history and add to GT
        addToHistory(expr + ' = ' + result);
        gtTotal += Number(result);

        expr = result.toString();
        lastWasResult = true;
        render();
    }catch(err){
        console.error('Calculator failed to evaluate expression:', expr, err);
        expr='Error';
        lastWasResult = false;
        render();
    }
}

// Toggle scientific keys
toggleBtn.addEventListener('click', ()=>{
    sciArea.classList.toggle('active');
});

// Degrees toggle
degToggle.addEventListener('change', e => useDegrees = e.target.checked);

// Update history display
function addToHistory(entry){
    history.push(entry);
    historyContainer.classList.add('active');
    historyContainer.style.display='block';
    historyList.innerHTML = history.map(h => `<li>${h}</li>`).join('');
}

// Button clicks
document.addEventListener('click', e=>{
    const btn = e.target.closest('button');
    if(!btn) return;
    const value = btn.dataset.value;
    const action = btn.dataset.action;

    if(value){
        appendToken(value);
        return;
    }

    switch(action){
        // existing actions
        case 'clear': clearAll(); break;
        case 'back': backspace(); break;
        case 'equals': compute(); break;
        case 'history':
            historyContainer.classList.toggle('active');
            historyContainer.style.display = historyContainer.classList.contains('active') ? 'block' : 'none';
            break;

        // scientific shortcuts already present in original code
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

        // NEW actions added
        case 'gt': // recall GT total into expression
            // if lastWasResult and user presses GT followed by number, we should reset appropriately
            if(lastWasResult) { expr = ''; lastWasResult = false; }
            appendToken(String(gtTotal));
            break;
        case 'gtshow': // show GT in result only (no append)
            expressionEl.textContent = `GT: ${gtTotal}`;
            resultEl.textContent = gtTotal.toString();
            lastWasResult = true;
            break;
        case 'mu': // enter MU mode: store current value as base and wait for percent entry
            {
                const val = parseFloat(expr);
                if(isNaN(val)){
                    // If expression not a number, attempt to compute it first
                    try {
                        compute();
                        muBase = parseFloat(expr);
                        if(!isNaN(muBase)) {
                            muMode = true;
                            expr = ''; // wait for percent value
                            render();
                        } else {
                            expr = 'Error';
                            render();
                        }
                    } catch(err) {
                        console.error('Calculator failed to evaluate MU base:', err);
                        expr = 'Error'; render();
                    }
                } else {
                    muBase = val;
                    muMode = true;
                    expr = '';
                    render();
                }
            }
            break;
        case 'mc': memory = 0; break;
        case 'mr': // recall memory - append
            if(lastWasResult){ expr = ''; lastWasResult = false; }
            appendToken(String(memory)); break;
        case 'mplus': {
            const val = parseFloat(expr);
            if(!isNaN(val)) memory += val;
            else console.warn('M+ ignored: current entry is not a number:', expr);
            break;
        }
        case 'mminus': {
            const val = parseFloat(expr);
            if(!isNaN(val)) memory -= val;
            else console.warn('M- ignored: current entry is not a number:', expr);
            break;
        }
        case 'neg': toggleSign(); break;
        case 'ce': clearEntry(); break;

        default: break;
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
