// Decodes the generated data files: "first,delta,delta,..." in decimetres, to metres.
export function decodeDeltas(s) {
    const out = [];
    let x = 0;
    for (const v of s.split(',')) {
        x += Number(v);
        out.push(x / 10);
    }
    return out;
}
