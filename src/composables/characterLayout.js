// Measure only the four variable rows, at their actual column widths. Nothing
// from the sizing pass survives in the accessibility tree or the next paint.
export function reserveCharacterRows(panel, members) {
  const rows = [
    ['.cast-identity', person => [person.name, person.nameJa, person.role, 'CV. ' + person.cv]],
    ['.cast-bio', person => [person.description, ...person.personality]],
    ['.cast-quote', person => [person.lineKind, person.originalLine]],
    ['.cast-connection', person => [person.connectionTitle, person.connection]]
  ];
  const probe = document.createElement('div');
  probe.inert = true;
  probe.style.cssText = 'position:absolute;visibility:hidden;pointer-events:none;contain:layout';
  const groups = rows.map(([selector, values]) => {
    const row = panel.querySelector(selector);
    const width = row.getBoundingClientRect().width;
    if (!width) return null; // The impression may be hidden by a reaction.
    const samples = members.map(person => {
      const sample = row.cloneNode(true);
      sample.style.cssText = `width:${width}px;min-height:0`;
      const fields = sample.querySelectorAll('h3, p, span, li');
      values(person).forEach((value, i) => {
        // The connection follows its label as a plain text node.
        (fields[i] || sample.lastChild).textContent = value;
      });
      probe.append(sample);
      return sample;
    });
    return { row, samples };
  }).filter(Boolean);
  panel.append(probe);
  const heights = groups.map(({ samples }) => Math.max(...samples.map(el => el.getBoundingClientRect().height)));
  probe.remove();
  groups.forEach(({ row }, i) => { row.style.minHeight = heights[i] + 'px'; });
}
