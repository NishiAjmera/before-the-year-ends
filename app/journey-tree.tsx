// Each position is a leaf on the same growing illustration, never a random layout.
const leaves = [
 [141,42,-8],[119,71,-62],[159,76,38],[99,97,-75],[177,105,57],
 [126,43,-40],[157,44,28],[96,70,-58],[182,78,51],[78,102,-69],
 [196,107,64],[116,105,-38],[163,111,34],[113,24,-30],[170,29,35],
 [77,63,-63],[199,66,53],[59,98,-70],[214,97,67],[91,40,-48],
 [189,43,44],[67,124,-80],[210,125,75],[101,129,-54],[182,132,56],
 [133,18,-11],[151,16,16],[59,79,-65],[220,79,65],[87,151,-63],[194,151,65],
];
export default function JourneyTree({count}:{count:number}) {
 const grown=Math.min(31,Math.max(0,count));
 return <div className="journey"><svg className="journey-tree" viewBox="35 0 200 202" role="img" aria-label={`Writing tree with ${grown} of 31 leaves. One leaf for each published article.`}>
 <defs><linearGradient id="leaf-wash" x1="0" x2="1" y1="0" y2="1"><stop stopColor="#9bacc0"/><stop offset="1" stopColor="#80749c"/></linearGradient></defs>
 <ellipse cx="139" cy="187" rx="65" ry="7" fill="#e9e4ee"/>
 <g fill="none" stroke="#918297" strokeLinecap="round" strokeLinejoin="round">
 <path d="M133 185 Q143 150 139 116 Q134 77 141 42 M140 130 Q117 117 99 97 M139 113 Q163 102 177 105 M139 100 Q119 86 119 71 M138 85 Q156 81 159 76" strokeWidth="2.4"/>
 <path d="M135 160 Q109 146 87 151 M140 151 Q171 142 194 151 M134 146 Q111 126 101 129 M142 139 Q167 120 182 132 M120 139 Q84 133 67 124 M163 140 Q195 136 210 125 M120 112 Q86 105 78 102 M162 111 Q192 116 196 107 M102 103 Q82 84 96 70 M170 105 Q186 93 182 78 M139 72 Q130 62 126 43 M143 67 Q151 59 157 44 M128 61 Q109 47 113 24 M151 59 Q164 45 170 29 M96 85 Q79 78 77 63 M183 92 Q197 82 199 66 M88 103 Q70 109 59 98 M191 107 Q204 109 214 97 M112 66 Q95 55 91 40 M168 65 Q180 51 189 43 M140 48 Q130 35 133 18 M141 42 Q148 28 151 16 M80 92 Q67 87 59 79 M196 89 Q214 90 220 79 M129 120 L116 105 M150 124 L163 111" strokeWidth="1.1"/>
 <path d="M133 184 Q124 188 115 187 M135 183 Q145 188 158 187" strokeWidth="1.5"/>
 </g>
 {leaves.slice(0,grown).map(([x,y,angle],i)=><g key={i} className="tree-leaf" transform={`translate(${x} ${y}) rotate(${angle})`}><title>Article {i+1}</title><path d="M0 4 C-14 -3 -13 -18 0 -26 C13 -17 13 -3 0 4Z" fill={i%4===0?'#a0ad98':i%4===1?'#b1a1bf':'url(#leaf-wash)'} opacity=".9"/><path d="M0 2 Q-2 -9 0 -21" fill="none" stroke="#faf9fc" strokeWidth=".7" opacity=".65"/></g>)}
 </svg><div className="journey-caption"><span>{grown} <span className="journey-total">/ 31</span></span><small>{grown===31?'A month, in full bloom.':'One article. One new leaf.'}</small></div></div>
}
