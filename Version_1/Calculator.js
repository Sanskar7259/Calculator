// Safe expression evaluator: tokenises and parses the expression instead of
// handing it to the JavaScript engine, so no arbitrary code can be executed.
const CONSTANTS = { pi: Math.PI, e: Math.E };
const FUNCTIONS = {
    sin: (x, deg) => Math.sin(deg ? x * Math.PI / 180 : x),
    cos: (x, deg) => Math.cos(deg ? x * Math.PI / 180 : x),
    tan: (x, deg) => Math.tan(deg ? x * Math.PI / 180 : x),
    ln: x => Math.log(x),
    log: x => Math.log10(x),
    sqrt: x => Math.sqrt(x)
};

function tokenize(input){
    const tokens = [];
    let i = 0;
    while(i < input.length){
        const ch = input[i];
        if(/\s/.test(ch)){ i++; continue; }
        if(/[0-9.]/.test(ch)){
            let num = '';
            while(i < input.length && /[0-9.]/.test(input[i])) num += input[i++];
            if(!/^\d*\.?\d+$|^\d+\.$/.test(num)) throw new Error('Invalid number: ' + num);
            tokens.push({ type: 'number', value: parseFloat(num) });
            continue;
        }
        if(/[a-z]/i.test(ch)){
            let name = '';
            while(i < input.length && /[a-z]/i.test(input[i])) name += input[i++];
            const lower = name.toLowerCase();
            if(Object.prototype.hasOwnProperty.call(FUNCTIONS, lower)) tokens.push({ type: 'func', value: lower });
            else if(Object.prototype.hasOwnProperty.call(CONSTANTS, lower)) tokens.push({ type: 'number', value: CONSTANTS[lower] });
            else throw new Error('Unknown identifier: ' + name);
            continue;
        }
        if(ch === '√'){ tokens.push({ type: 'func', value: 'sqrt' }); i++; continue; }
        if(ch === '*' && input[i+1] === '*'){ tokens.push({ type: 'op', value: '^' }); i += 2; continue; }
        if('+-*/%^()'.includes(ch)){
            tokens.push({ type: ch === '(' || ch === ')' ? ch : 'op', value: ch });
            i++;
            continue;
        }
        throw new Error('Unexpected character: ' + ch);
    }
    return tokens;
}

function evaluateExpression(input, useDegrees){
    const tokens = tokenize(input);
    let pos = 0;
    const peek = () => tokens[pos];
    const eat = value => {
        const token = tokens[pos];
        if(!token || (token.type !== value && token.value !== value)) throw new Error('Expected ' + value);
        pos++;
        return token;
    };

    function parseExpression(){
        let left = parseTerm();
        while(peek() && peek().type === 'op' && (peek().value === '+' || peek().value === '-')){
            const op = tokens[pos++].value;
            const right = parseTerm();
            left = op === '+' ? left + right : left - right;
        }
        return left;
    }

    function parseTerm(){
        let left = parseUnary();
        while(peek() && peek().type === 'op' && ['*','/','%'].includes(peek().value)){
            const op = tokens[pos++].value;
            const right = parseUnary();
            if(op === '*') left *= right;
            else if(op === '/') left /= right;
            else left %= right;
        }
        return left;
    }

    function parseUnary(){
        if(peek() && peek().type === 'op' && (peek().value === '-' || peek().value === '+')){
            const op = tokens[pos++].value;
            const value = parseUnary();
            return op === '-' ? -value : value;
        }
        return parsePower();
    }

    function parsePower(){
        const base = parsePrimary();
        if(peek() && peek().type === 'op' && peek().value === '^'){
            pos++;
            return Math.pow(base, parseUnary());
        }
        return base;
    }

    function parsePrimary(){
        const token = peek();
        if(!token) throw new Error('Unexpected end of expression');
        if(token.type === 'number'){ pos++; return token.value; }
        if(token.type === 'func'){
            pos++;
            eat('(');
            const arg = parseExpression();
            eat(')');
            return FUNCTIONS[token.value](arg, useDegrees);
        }
        if(token.type === '('){
            pos++;
            const value = parseExpression();
            eat(')');
            return value;
        }
        throw new Error('Unexpected token: ' + token.value);
    }

    const result = parseExpression();
    if(pos !== tokens.length) throw new Error('Unexpected token: ' + tokens[pos].value);
    return result;
}

const calcCard = document.querySelector('.calculator');
const expressionEl = document.getElementById('expression');
const resultEl = document.getElementById('result');
const degToggle = document.getElementById('degToggle');
const toggleBtn = document.getElementById('openSci');
const sciArea = document.querySelector('.sci-area');
const historyContainer = document.getElementById('historyContainer');
const historyList = document.getElementById('historyList');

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
        const result = evaluateExpression(expr, useDegrees);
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
    historyList.replaceChildren(...history.map(h => {
        const li = document.createElement('li');
        li.textContent = h;
        return li;
    }));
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
