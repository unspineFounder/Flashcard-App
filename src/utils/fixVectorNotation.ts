export function fixLatex(tex: string): string {
    if (!tex) return tex;
    let r = tex;
    const orig = tex;

    // AI generated dots instead of vectors?
    r = r.replace(/\\dot\{([A-Za-z])\}/g, '\\overset{\\rightarrow}{$1}');

    // Basis vectors
    r = r.replace(/(?<!\\overset\{\\rightarrow\}\{)(?<!\\vec\{)(?<!\\)e_(\\?(?:theta|phi|[rxyzRXYZ123]))/g, '\\overset{\\rightarrow}{e}_$1');
    r = r.replace(/(?<!\\overset\{\\rightarrow\}\{)(?<!\\vec\{)(?<!\\)e_\{(\\?(?:theta|phi|[rxyzRXYZ123]))\}/g, '\\overset{\\rightarrow}{e}_{$1}');
    
    // Nabla
    r = r.replace(/(?<!\\overset\{\\rightarrow\}\{)(?<!\\vec\{)\\nabla/g, '\\overset{\\rightarrow}{\\nabla}');
    
    // Common vectors: t, n, u, q, b, a, v
    const vectorVars = ['t', 'n', 'u', 'q', 'b', 'a', 'v'];
    for (const v of vectorVars) {
        const re = new RegExp(`(?<!\\\\mathbf\\{)(?<!\\\\vec\\{)(?<!\\\\overset\\{\\\\rightarrow\\}\\{)(?<![a-zA-Z\\\\])${v}(?![a-zA-Z])`, 'g');
        r = r.replace(re, `\\overset{\\rightarrow}{${v}}`);
    }

    // Bold tensors: F, I, C, B, S, P
    const tensorVars = ['F', 'I', 'C', 'B', 'S', 'P'];
    for (const v of tensorVars) {
        const re = new RegExp(`(?<!\\\\mathbf\\{)(?<!\\\\)(?<![a-zA-Z])${v}(?![a-zA-Z_\\\\{])`, 'g');
        r = r.replace(re, `\\mathbf{${v}}`);
    }

    // Bold greek tensors
    r = r.replace(/(?<!\\boldsymbol\{)\\sigma/g, '\\boldsymbol{\\sigma}');
    r = r.replace(/\\boldsymbol\{\\boldsymbol\{\\sigma\}\}/g, '\\boldsymbol{\\sigma}');
    r = r.replace(/(?<!\\boldsymbol\{)\\varepsilon(?!_\{?p)/g, '\\boldsymbol{\\varepsilon}');
    r = r.replace(/\\boldsymbol\{\\boldsymbol\{\\varepsilon\}\}/g, '\\boldsymbol{\\varepsilon}');
    r = r.replace(/(?<!\\boldsymbol\{)\\omega/g, '\\boldsymbol{\\omega}');
    r = r.replace(/\\boldsymbol\{\\boldsymbol\{\\omega\}\}/g, '\\boldsymbol{\\omega}');
    r = r.replace(/(?<!\\boldsymbol\{)\\tau/g, '\\boldsymbol{\\tau}');
    r = r.replace(/\\boldsymbol\{\\boldsymbol\{\\tau\}\}/g, '\\boldsymbol{\\tau}');

    // Special fix for e_\theta
    if (orig.includes('e_\\theta') && !r.includes('\\overset{\\rightarrow}{e}')) {
        r = r.replace(/e_\\theta/g, '\\overset{\\rightarrow}{e}_\\theta');
    }
    
    // SWEEP: If the user hated \overrightarrow or KaTeX generated \vec, nuke it
    r = r.replace(/\\overrightarrow\{([^}]+)\}/g, '\\overset{\\rightarrow}{$1}');
    r = r.replace(/\\vec\{([^}]+)\}/g, '\\overset{\\rightarrow}{$1}');

    if (r !== orig) {
        console.log(`[fixLatex] changed: "${orig}" -> "${r}"`);
    } else if (orig.includes('e_')) {
        console.log(`[fixLatex] MISSED e_: "${orig}"`);
    }
    
    return r;
}
