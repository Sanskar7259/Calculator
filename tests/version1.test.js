const { loadCalculator } = require('./helpers/loadCalculator');

let calc;
beforeEach(() => {
    calc = loadCalculator(1);
});

describe('display rendering', () => {
    test('starts empty', () => {
        expect(calc.expression).toBe('\u00A0');
        expect(calc.result).toBe('0');
    });

    test('mirrors the typed expression', () => {
        calc.input('12+3');
        expect(calc.expression).toBe('12+3');
        expect(calc.result).toBe('12+3');
    });
});

describe('editing', () => {
    test('backspace removes the last character', () => {
        calc.input('123').press('back');
        expect(calc.result).toBe('12');
    });

    test('clear empties the expression', () => {
        calc.input('123').press('clear');
        expect(calc.result).toBe('0');
    });

    test('backspace on an empty expression is a no-op', () => {
        calc.press('back');
        expect(calc.result).toBe('0');
    });
});

describe('arithmetic', () => {
    test.each([
        ['2+3', '5'],
        ['9-4', '5'],
        ['6*7', '42'],
        ['8/2', '4'],
        ['2+3*4', '14']
    ])('%s = %s', (expression, expected) => {
        calc.input(expression).press('equals');
        expect(calc.result).toBe(expected);
    });

    test('equals on an empty expression does nothing', () => {
        calc.press('equals');
        expect(calc.result).toBe('0');
        expect(calc.historyEntries).toEqual([]);
    });

    test('invalid expressions render an error', () => {
        calc.input('2++').press('equals');
        expect(calc.result).toBe('Error');
    });

    test('the result becomes the new expression', () => {
        calc.input('2+3').press('equals').input('+1').press('equals');
        expect(calc.result).toBe('6');
    });
});

describe('scientific tokens', () => {
    test('pi and e resolve to their constants', () => {
        calc.press('pi').press('equals');
        expect(Number(calc.result)).toBeCloseTo(Math.PI, 10);

        calc.press('clear').press('e').press('equals');
        expect(Number(calc.result)).toBeCloseTo(Math.E, 10);
    });

    test('square root', () => {
        calc.press('sqrt').input('9').key(')').press('equals');
        expect(calc.result).toBe('3');
    });

    test('powers', () => {
        calc.input('3').press('pow2').press('equals');
        expect(calc.result).toBe('9');

        calc.press('clear').input('2').press('pow3').press('equals');
        expect(calc.result).toBe('8');

        calc.press('clear').input('2').press('pow').input('5').press('equals');
        expect(calc.result).toBe('32');
    });

    test('base 10 logarithm', () => {
        calc.press('log').input('100').key(')').press('equals');
        expect(calc.result).toBe('2');
    });

    // Known bug: `ln(` is rewritten to `Math.log(`, which the following `log(`
    // rule then rewrites again into `Math.Math.log10(`.
    test('natural logarithm currently fails', () => {
        calc.press('ln').input('1').key(')').press('equals');
        expect(calc.result).toBe('Error');
    });

    test('reciprocal', () => {
        calc.press('inv').input('4').key(')').key(')').press('equals');
        expect(calc.result).toBe('0.25');
    });

    test('trigonometry in radians', () => {
        calc.press('sin').input('0').key(')').press('equals');
        expect(calc.result).toBe('0');
    });

    test('trigonometry in degrees', () => {
        calc.setDegrees(true);
        calc.press('sin').input('90').key(')').press('equals');
        expect(Number(calc.result)).toBeCloseTo(1, 10);

        calc.press('clear').press('cos').input('0').key(')').press('equals');
        expect(Number(calc.result)).toBeCloseTo(1, 10);

        calc.press('clear').press('tan').input('45').key(')').press('equals');
        expect(Number(calc.result)).toBeCloseTo(1, 10);
    });

    test('degrees toggle can be turned back off', () => {
        calc.setDegrees(true).setDegrees(false);
        calc.press('cos').input('0').key(')').press('equals');
        expect(Number(calc.result)).toBeCloseTo(1, 10);
    });
});

describe('history', () => {
    test('records every computation and becomes visible', () => {
        calc.input('1+1').press('equals');
        calc.press('clear').input('2*3').press('equals');
        expect(calc.historyEntries).toEqual(['1+1 = 2', '2*3 = 6']);
        expect(calc.historyVisible).toBe(true);
    });

    test('the history button toggles the panel', () => {
        calc.press('history');
        expect(calc.historyVisible).toBe(true);
        calc.press('history');
        expect(calc.historyVisible).toBe(false);
    });
});

describe('keyboard input', () => {
    test('digits, decimal point and operators are appended', () => {
        calc.key('1').key('.').key('5').key('+').key('2');
        expect(calc.result).toBe('1.5+2');
    });

    test('Enter computes, Backspace deletes, Escape clears', () => {
        calc.key('4').key('*').key('2').key('Enter');
        expect(calc.result).toBe('8');
        calc.key('Backspace');
        expect(calc.result).toBe('0');
        calc.key('7').key('Escape');
        expect(calc.result).toBe('0');
    });

    test('percent and parentheses are appended', () => {
        calc.key('(').key('5').key('%').key('2').key(')');
        expect(calc.result).toBe('(5%2)');
    });

    test('unhandled keys are ignored', () => {
        calc.key('a').key('Shift');
        expect(calc.result).toBe('0');
    });
});

describe('scientific panel', () => {
    test('the toggle expands and collapses the panel', () => {
        const sciArea = calc.document.querySelector('.sci-area');
        calc.click('#openSci');
        expect(sciArea.classList.contains('active')).toBe(true);
        expect(sciArea.style.opacity).toBe('1');
        calc.click('#openSci');
        expect(sciArea.classList.contains('active')).toBe(false);
        expect(sciArea.style.maxHeight).toBe('0px');
    });
});

describe('non-button clicks', () => {
    test('clicking outside a button leaves the expression untouched', () => {
        calc.input('5');
        calc.document.querySelector('.display-area').click();
        expect(calc.result).toBe('5');
    });
});
