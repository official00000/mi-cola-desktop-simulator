import { useState } from 'react';

const KEYS = [
  ['C', '±', '%', '÷'],
  ['7', '8', '9', '×'],
  ['4', '5', '6', '−'],
  ['1', '2', '3', '+'],
  ['0', '.', '⌫', '='],
];

export function CalculatorApp() {
  const [display, setDisplay] = useState('0');
  const [acc, setAcc] = useState<number | null>(null);
  const [op, setOp] = useState<string | null>(null);
  const [fresh, setFresh] = useState(true);

  const num = parseFloat(display.replace(/,/g, '')) || 0;
  const show = (v: number) => {
    const s = Number.isFinite(v) ? String(Math.round(v * 1e10) / 1e10) : 'Error';
    setDisplay(s);
  };

  const apply = (a: number, b: number, o: string) =>
    o === '+' ? a + b : o === '−' ? a - b : o === '×' ? a * b : o === '÷' ? (b === 0 ? NaN : a / b) : b;

  const press = (k: string) => {
    if (k >= '0' && k <= '9') {
      setDisplay(fresh || display === '0' ? k : display + k);
      setFresh(false);
      return;
    }
    switch (k) {
      case '.':
        if (!display.includes('.')) setDisplay(display + '.');
        setFresh(false);
        break;
      case 'C':
        setDisplay('0');
        setAcc(null);
        setOp(null);
        setFresh(true);
        break;
      case '⌫':
        setDisplay(display.length > 1 ? display.slice(0, -1) : '0');
        break;
      case '±':
        setDisplay(display.startsWith('-') ? display.slice(1) : '-' + display);
        break;
      case '%':
        show(num / 100);
        setFresh(true);
        break;
      case '+': case '−': case '×': case '÷':
        setAcc(acc !== null && op && !fresh ? apply(acc, num, op) : num);
        if (acc !== null && op && !fresh) show(apply(acc, num, op));
        setOp(k);
        setFresh(true);
        break;
      case '=':
        if (op !== null && acc !== null) {
          show(apply(acc, num, op));
          setAcc(null);
          setOp(null);
          setFresh(true);
        }
        break;
    }
  };

  return (
    <div className="flex h-full flex-col bg-black/30">
      <div className="flex h-20 items-end justify-end px-4 pb-2">
        <span className="truncate text-4xl font-light text-white tabular-nums">{display}</span>
      </div>
      <div className="grid flex-1 grid-cols-4 gap-1.5 p-3">
        {KEYS.flat().map((k) => {
          const isOp = ['÷', '×', '−', '+', '='].includes(k);
          const isFn = ['C', '±', '%', '⌫'].includes(k);
          return (
            <button
              key={k}
              onClick={() => press(k)}
              className={`rounded-lg text-base font-medium transition active:scale-95 ${
                isOp
                  ? 'bg-sky-500 text-white hover:bg-sky-400'
                  : isFn
                    ? 'bg-white/20 text-white hover:bg-white/30'
                    : 'bg-white/10 text-white hover:bg-white/15'
              }`}
            >
              {k}
            </button>
          );
        })}
      </div>
    </div>
  );
}
