// Pfeiltasten in einer Reihe gleichartiger Knöpfe (Punkte im Jahresband): Die Reihe ist nur ein
// einziger Tab-Halt, innerhalb wechseln die Pfeiltasten. Ohne DOM, damit es sich testen lässt.

// Neuer Index nach einem Tastendruck, oder null, wenn die Taste hier nichts bewirkt.
// Rechts/Unten: nächster, Links/Oben: voriger (am Rand bleibt es stehen, kein Umlauf),
// Pos1/Ende: erster/letzter.
export function reihenSchritt(taste, index, anzahl) {
  if (!Number.isInteger(anzahl) || anzahl < 1) return null;
  const jetzt = Math.min(Math.max(0, Number.isInteger(index) ? index : 0), anzahl - 1);
  switch (taste) {
    case 'ArrowRight':
    case 'ArrowDown':
      return Math.min(jetzt + 1, anzahl - 1);
    case 'ArrowLeft':
    case 'ArrowUp':
      return Math.max(jetzt - 1, 0);
    case 'Home':
      return 0;
    case 'End':
      return anzahl - 1;
    default:
      return null;
  }
}
