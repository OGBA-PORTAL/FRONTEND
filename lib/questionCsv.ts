export type ParsedQuestion = {
    text: string;
    options: { A: string; B: string; C: string; D?: string };
    correctAnswer: 'A' | 'B' | 'C' | 'D';
    points: number;
};
export type CsvProblem = { row: number; message: string };
export type CsvResult = { questions: ParsedQuestion[]; problems: CsvProblem[]; total: number };

/** The separator a file uses: whichever of comma, semicolon or tab is commonest in its first non-empty line. */
export function detectDelimiter(text: string): ',' | ';' | '\t' {
    const first = text.split(/\r\n|\n|\r/).find((l) => l.trim() !== '') ?? '';
    const count = (d: string) => first.split(d).length - 1;
    let best: ',' | ';' | '\t' = ',';
    for (const d of [';', '\t'] as const) if (count(d) > count(best)) best = d;
    return best;
}

/** Splits CSV text into rows of cells: handles quotes, doubled quotes, commas, semicolons or tabs, \r\n and a BOM. */
export function splitCsv(input: string): string[][] {
    const text = input.replace(/^﻿/, '');
    const delimiter = detectDelimiter(text);
    const rows: string[][] = [];
    let row: string[] = [];
    let cell = '';
    let quoted = false;
    for (let i = 0; i < text.length; i++) {
        const ch = text[i];
        if (quoted) {
            if (ch === '"' && text[i + 1] === '"') {
                cell += '"';
                i++;
            } else if (ch === '"') quoted = false;
            else cell += ch;
        } else if (ch === '"') quoted = true;
        else if (ch === delimiter) {
            row.push(cell);
            cell = '';
        } else if (ch === '\n' || ch === '\r') {
            if (ch === '\r' && text[i + 1] === '\n') i++;
            row.push(cell);
            rows.push(row);
            row = [];
            cell = '';
        } else cell += ch;
    }
    if (cell !== '' || row.length) {
        row.push(cell);
        rows.push(row);
    }
    return rows.filter((r) => r.some((c) => c.trim() !== '')).map((r) => unwrap(r, delimiter));
}

/**
 * Some tools save every line as one quoted cell ("Question,A,B,C,D,Answer,Points"), so the row arrives as a single
 * cell. When that cell is itself a delimited line, split it again.
 */
function unwrap(row: string[], delimiter: string): string[] {
    if (row.length !== 1 || (row[0].match(new RegExp(`\\${delimiter}`, 'g'))?.length ?? 0) < 5) return row;
    const inner = splitCsv(row[0])[0];
    return inner && inner.length > 1 ? inner : row;
}

/** Turns CSV text (Question, A, B, C, D, Answer, Points) into valid questions plus a plain-language list of what's wrong. */
export function parseQuestionCsv(input: string): CsvResult {
    const rows = splitCsv(input);
    const questions: ParsedQuestion[] = [];
    const problems: CsvProblem[] = [];
    let total = 0;
    rows.forEach((raw, index) => {
        const cells = raw.map((c) => c.trim());
        if (index === 0 && /^question/i.test(cells[0] ?? '')) return;
        total++;
        const row = index + 1;
        const [text = '', A = '', B = '', C = '', D = '', answerRaw = '', pointsRaw = ''] = cells;
        if (cells.length < 6)
            return void problems.push({
                row,
                message: `Has ${cells.length} columns; needs question, four options and the answer.`,
            });
        if (!text) return void problems.push({ row, message: 'The question text is empty.' });
        if (text.length > 2000)
            return void problems.push({ row, message: 'The question is longer than 2000 characters.' });
        // Three or four options: D may be left empty, but then it cannot be the answer.
        const empty = (['A', 'B', 'C'] as const).filter((_, i) => ![A, B, C][i]);
        if (empty.length) return void problems.push({ row, message: `Option ${empty.join(', ')} is empty.` });
        if ([A, B, C, D].some((o) => o.length > 500))
            return void problems.push({ row, message: 'An option is longer than 500 characters.' });
        const answer = answerRaw.toUpperCase();
        if (!['A', 'B', 'C', 'D'].includes(answer))
            return void problems.push({ row, message: `Answer must be A, B, C or D (found "${answerRaw}").` });
        if (answer === 'D' && !D) return void problems.push({ row, message: 'The answer is D but option D is empty.' });
        const points = pointsRaw === '' ? 1 : Number(pointsRaw);
        if (!Number.isInteger(points) || points < 1 || points > 100)
            return void problems.push({
                row,
                message: `Points must be a whole number from 1 to 100 (found "${pointsRaw}").`,
            });
        questions.push({
            text,
            options: { A, B, C, ...(D ? { D } : {}) },
            correctAnswer: answer as ParsedQuestion['correctAnswer'],
            points,
        });
    });
    return { questions, problems, total };
}

export const CSV_TEMPLATE =
    'Question,A,B,C,D,Answer,Points\n"Who is the founder of the Royal Ambassadors?",Option one,Option two,Option three,Option four,A,1\n';
