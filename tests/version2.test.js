const { loadCalculator } = require('./helpers/loadCalculator');

let calc;
beforeEach(() => {
    calc = loadCalculator(2);
});

describe('display rendering', () => {
    test('starts empty', () => {
        expect(calc.expression).toBe('\u00A0');
        expect(calc.result).toBe('0');
    });

    test('mirrors the typed expression', () => {
        calc.input('12+3');
        expect(calc.result).toBe('12+3');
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

    test('typing a digit after a result starts a new expression', () => {
        calc.input('2+3').press('equals').input('7');
        expect(calc.result).toBe('7');
    });

    // Known quirk: the "last entry was a result" flag survives an operator, so
    // the digit after it still wipes the expression instead of extending it.
    test('typing an operator then a digit after a result restarts the entry', () => {
        calc.input('2+3').press('equals').input('*2');
        expect(calc.result).toBe('2');
    });

    test('typing after an error keeps the error text', () => {
        calc.input('2++').press('equals').input('5');
        expect(calc.result).toBe('Error5');
    });
});

describe('editing', () => {
    test('backspace removes the last character', () => {
        calc.input('123').press('back');
        expect(calc.result).toBe('12');
    });

    test('clear resets the expression', () => {
        calc.input('123').press('clear');
        expect(calc.result).toBe('0');
    });

    test('clear cancels a pending markup', () => {
        calc.input('200').press('mu').press('clear').input('10').press('equals');
        expect(calc.result).toBe('10');
    });
});

describe('clear entry', () => {
    test('removes the trailing number but keeps the operator', () => {
        calc.input('12+34').press('ce');
        expect(calc.result).toBe('12+');
    });

    test('removes a whole parenthesised group', () => {
        calc.press('sqrt').input('9').key(')').press('ce');
        expect(calc.result).toBe('\u221a');
    });

    test('keeps the leading operand when a group follows an operator', () => {
        calc.input('5*').press('sqrt').input('9').key(')').press('ce');
        expect(calc.result).toBe('5*\u221a');
    });

    test('clears an expression that does not end in a number', () => {
        calc.input('12+').press('ce');
        expect(calc.result).toBe('0');
    });

    test('clears the error state', () => {
        calc.input('2++').press('equals').press('ce');
        expect(calc.result).toBe('0');
    });
});

describe('sign toggle', () => {
    test('negates a plain number', () => {
        calc.input('42').press('neg');
        expect(calc.result).toBe('-42');
    });

    test('negates a negative number back to positive', () => {
        calc.input('42').press('neg').press('neg');
        expect(calc.result).toBe('42');
    });

    test('wraps the last operand of an expression in parentheses', () => {
        calc.input('7+3').press('neg');
        expect(calc.result).toBe('7+(-3)');
    });

    test('leaves zero untouched', () => {
        calc.input('1+0').press('neg');
        expect(calc.result).toBe('1+0');
    });

    test('does nothing on an empty expression', () => {
        calc.press('neg');
        expect(calc.result).toBe('0');
    });
});

describe('memory', () => {
    test('M+ accumulates and MR recalls', () => {
        calc.input('5').press('mplus').press('clear');
        calc.input('3').press('mplus').press('clear');
        calc.press('mr');
        expect(calc.result).toBe('8');
    });

    test('M- subtracts', () => {
        calc.input('10').press('mplus').press('clear');
        calc.input('4').press('mminus').press('clear');
        calc.press('mr');
        expect(calc.result).toBe('6');
    });

    test('MC clears the memory', () => {
        calc.input('9').press('mplus').press('mc').press('clear').press('mr');
        expect(calc.result).toBe('0');
    });

    test('non numeric expressions are ignored by M+ and M-', () => {
        calc.input('1+').press('mplus').press('mminus').press('clear').press('mr');
        expect(calc.result).toBe('0');
    });

    test('MR replaces a displayed result instead of appending to it', () => {
        calc.input('7').press('mplus').press('clear');
        calc.input('1+1').press('equals').press('mr');
        expect(calc.result).toBe('7');
    });
});

describe('grand total', () => {
    test('accumulates every computed result', () => {
        calc.input('2+3').press('equals').press('clear');
        calc.input('4*5').press('equals').press('clear');
        calc.press('gt');
        expect(calc.result).toBe('25');
    });

    test('GT show displays the total without touching the expression', () => {
        calc.input('2+3').press('equals').press('clear');
        calc.press('gtshow');
        expect(calc.expression).toBe('GT: 5');
        expect(calc.result).toBe('5');
    });

    test('GT recall replaces a displayed result', () => {
        calc.input('2+3').press('equals').press('gt');
        expect(calc.result).toBe('5');
    });

    test('non finite results are not accumulated', () => {
        calc.input('1/0').press('equals').press('clear').press('gtshow');
        expect(calc.result).toBe('0');
    });
});

describe('markup (MU)', () => {
    test('applies the percent markup to the stored base', () => {
        calc.input('200').press('mu').input('10').press('equals');
        expect(Number(calc.result)).toBeCloseTo(220, 6);
        expect(calc.historyEntries).toEqual([`200 MU 10% = ${calc.result}`]);
    });

    test('computes the base first when the expression is not a number', () => {
        calc.press('sqrt').input('9').key(')').press('mu').input('10').press('equals');
        expect(Number(calc.result)).toBeCloseTo(3.3, 6);
    });

    test('errors when the base cannot be computed', () => {
        calc.press('sqrt').input('9').press('mu');
        expect(calc.result).toBe('Error');
    });

    test('errors when no percent was entered', () => {
        calc.input('200').press('mu').input('+').press('equals');
        expect(calc.result).toBe('Error');
    });

    test('the markup result feeds the grand total', () => {
        calc.input('200').press('mu').input('10').press('equals').press('clear');
        calc.press('gtshow');
        expect(Number(calc.result)).toBeCloseTo(220, 6);
    });
});

describe('scientific tokens', () => {
    test('pi and e resolve to their constants', () => {
        calc.press('pi').press('equals');
        expect(Number(calc.result)).toBeCloseTo(Math.PI, 10);

        calc.press('clear').press('e').press('equals');
        expect(Number(calc.result)).toBeCloseTo(Math.E, 10);
    });

    test('square root and powers', () => {
        calc.press('sqrt').input('9').key(')').press('equals');
        expect(calc.result).toBe('3');

        calc.press('clear').input('3').press('pow2').press('equals');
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
});

describe('history', () => {
    test('records every computation and opens the panel', () => {
        calc.input('1+1').press('equals').press('clear');
        calc.input('2*3').press('equals');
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
    test('the toggle switches the active class', () => {
        const sciArea = calc.document.querySelector('.sci-area');
        calc.click('#openSci');
        expect(sciArea.classList.contains('active')).toBe(true);
        calc.click('#openSci');
        expect(sciArea.classList.contains('active')).toBe(false);
    });
});

describe('non-button clicks', () => {
    test('clicking outside a button leaves the expression untouched', () => {
        calc.input('5');
        calc.document.querySelector('.display-area').click();
        expect(calc.result).toBe('5');
    });
});
