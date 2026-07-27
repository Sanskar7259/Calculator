/* Shared calculator core used by every calculator version. */
(function (global) {
    const ACTION_TOKENS = {
        pi: 'pi',
        e: 'e',
        sqrt: '√(',
        pow2: '**2',
        pow3: '**3',
        pow: '^',
        ln: 'ln(',
        log: 'log(',
        sin: 'sin(',
        cos: 'cos(',
        tan: 'tan(',
        inv: '(1/('
    };

    function tokenForAction(action) {
        return Object.prototype.hasOwnProperty.call(ACTION_TOKENS, action) ? ACTION_TOKENS[action] : null;
    }

    function getElements() {
        return {
            calcCard: document.querySelector('.calculator'),
            expressionEl: document.getElementById('expression'),
            resultEl: document.getElementById('result'),
            degToggle: document.getElementById('degToggle'),
            toggleBtn: document.getElementById('openSci'),
            sciArea: document.querySelector('.sci-area'),
            historyContainer: document.getElementById('historyContainer'),
            historyList: document.getElementById('historyList')
        };
    }

    function renderDisplay(els, expr) {
        els.expressionEl.textContent = expr || '\u00A0';
        els.resultEl.textContent = expr ? expr : '0';
    }

    function renderHistoryList(historyList, entries) {
        historyList.replaceChildren(...entries.map(h => {
            const li = document.createElement('li');
            li.textContent = h;
            return li;
        }));
    }

    function normalize(expr, useDegrees) {
        let normalized = expr.replace(/\^/g, '**')
                             .replace(/\bpi\b/gi, Math.PI)
                             .replace(/\be\b/gi, Math.E)
                             .replace(/√/g, 'Math.sqrt')
                             .replace(/\bln\(/gi, 'Math.log(')
                             .replace(/\blog\(/gi, 'Math.log10(')
                             .replace(/\bsin\(/gi, 'Math.sin(')
                             .replace(/\bcos\(/gi, 'Math.cos(')
                             .replace(/\btan\(/gi, 'Math.tan(');
        if (useDegrees) {
            normalized = normalized.replace(/Math\.sin\(([^)]+)\)/gi, 'Math.sin(($1)*Math.PI/180)')
                                   .replace(/Math\.cos\(([^)]+)\)/gi, 'Math.cos(($1)*Math.PI/180)')
                                   .replace(/Math\.tan\(([^)]+)\)/gi, 'Math.tan(($1)*Math.PI/180)');
        }
        return normalized;
    }

    function evaluate(expr, useDegrees) {
        return Function('"use strict";return (' + normalize(expr, useDegrees) + ')')();
    }

    function bindKeyboard(handlers) {
        window.addEventListener('keydown', e => {
            const key = e.key;
            if ((key >= '0' && key <= '9') || key == '.') handlers.appendToken(key);
            else if ('+-*/^()'.includes(key)) handlers.appendToken(key);
            else if (key == '%') handlers.appendToken('%');
            else if (key == 'Enter') handlers.compute();
            else if (key == 'Backspace') handlers.backspace();
            else if (key == 'Escape') handlers.clearAll();
        });
    }

    global.CalcCore = {
        ACTION_TOKENS,
        tokenForAction,
        getElements,
        renderDisplay,
        renderHistoryList,
        normalize,
        evaluate,
        bindKeyboard
    };
})(window);
