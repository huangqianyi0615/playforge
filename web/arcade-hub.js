/* PlayForge v0.3.0 Dual-Mode Arcade Cartridge Hub & Immersive Single-Game Stage */
(function () {
  "use strict";

  const CATEGORIES = [
    { id: "all", label: "全部", count: 9 },
    { id: "physics", label: "物理手感", count: 4 },
    { id: "reflex", label: "极限反应", count: 3 },
    { id: "craft", label: "创意造景", count: 2 }
  ];

  const CATEGORY_LABELS = {
    physics: "物理手感",
    reflex: "极限反应",
    craft: "创意造景"
  };

  const SVG_COVERS = {
    pelican: [
      '<svg viewBox="0 0 320 200" aria-hidden="true">',
      '<rect width="320" height="200" fill="#FDF5E6"/>',
      '<circle cx="56" cy="42" r="22" fill="#FBE5BA"/>',
      '<path d="M0 144 Q72 108 152 132 T320 124 L320 162 L0 162 Z" fill="#E8E4CE"/>',
      '<path d="M0 154 Q112 128 214 146 T320 138 L320 164 L0 164 Z" fill="#DCE5D4"/>',
      '<rect x="0" y="156" width="320" height="44" fill="#EFE4CF"/>',
      '<line x1="0" y1="156" x2="320" y2="156" stroke="#1C2029" stroke-width="2.2"/>',
      '<line x1="16" y1="178" x2="304" y2="178" stroke="#FFFDF8" stroke-width="4" stroke-linecap="round" stroke-dasharray="22 18"/>',
      '<g fill="none" stroke-linecap="round" stroke-linejoin="round">',
      '<path d="M226 36 L278 36" stroke="#D9483B" stroke-width="2.6"/>',
      '<path d="M270 30 L279 36 L270 42" stroke="#D9483B" stroke-width="2.6"/>',
      '<path d="M242 52 L294 52" stroke="#167F5C" stroke-width="2.4"/>',
      '<path d="M286 46 L295 52 L286 58" stroke="#167F5C" stroke-width="2.4"/>',
      '<path d="M214 66 L252 66" stroke="#D6C7AE" stroke-width="2"/>',
      '</g>',
      '<g transform="rotate(5 156 146)">',
      '<circle cx="114" cy="144" r="24" fill="#FFFDF8" stroke="#1C2029" stroke-width="3.2"/>',
      '<circle cx="114" cy="144" r="5" fill="#D9483B" stroke="#1C2029" stroke-width="1.8"/>',
      '<path d="M114 122 L114 166 M92 144 L136 144 M99 129 L129 159 M129 129 L99 159" stroke="#9B9284" stroke-width="1.3"/>',
      '<circle cx="196" cy="144" r="24" fill="#FFFDF8" stroke="#1C2029" stroke-width="3.2"/>',
      '<circle cx="196" cy="144" r="5" fill="#D9483B" stroke="#1C2029" stroke-width="1.8"/>',
      '<path d="M196 122 L196 166 M174 144 L218 144 M181 129 L211 159 M211 129 L181 159" stroke="#9B9284" stroke-width="1.3"/>',
      '<path d="M114 144 L144 108 L184 108 L154 144 Z M144 108 L154 144 M196 144 L181 94 L196 90" fill="none" stroke="#D9483B" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/>',
      '<path d="M135 104 L154 104" stroke="#1C2029" stroke-width="4" stroke-linecap="round"/>',
      '<circle cx="154" cy="144" r="6" fill="#FAF7F0" stroke="#1C2029" stroke-width="2"/>',
      '<ellipse cx="144" cy="86" rx="22" ry="15" fill="#FFFDF8" stroke="#1C2029" stroke-width="2.4"/>',
      '<path d="M132 84 Q146 77 159 87 Q146 95 132 89 Z" fill="#F2E9D9" stroke="#1C2029" stroke-width="1.8"/>',
      '<path d="M156 79 C158 63 163 54 170 54 C178 54 181 62 178 72 L171 84" fill="#FFFDF8" stroke="#1C2029" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>',
      '<circle cx="171" cy="61" r="10.5" fill="#FFFDF8" stroke="#1C2029" stroke-width="2.4"/>',
      '<path d="M179 58 L216 64 C213 78 197 84 179 74 Z" fill="#F1A82B" stroke="#1C2029" stroke-width="2.2" stroke-linejoin="round"/>',
      '<path d="M179 62 L214 66" stroke="#1C2029" stroke-width="1.8" stroke-linecap="round"/>',
      '<circle cx="173" cy="59" r="2.3" fill="#1C2029"/>',
      '<circle cx="173.7" cy="58.2" r="0.8" fill="#FFFDF8"/>',
      '<path d="M150 99 L154 138 L163 141" fill="none" stroke="#E08B1A" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>',
      '</g>',
      '</svg>'
    ].join(""),

    office: [
      '<svg viewBox="0 0 320 200" aria-hidden="true">',
      '<rect width="320" height="200" fill="#F7EFE2"/>',
      '<rect x="0" y="138" width="320" height="62" fill="#ECDCC4"/>',
      '<line x1="0" y1="138" x2="320" y2="138" stroke="#1C2029" stroke-width="2"/>',
      '<g>',
      '<rect x="24" y="28" width="114" height="92" rx="10" fill="#FFFDF8" stroke="#1C2029" stroke-width="2.2"/>',
      '<path d="M24 38 Q24 28 34 28 L128 28 Q138 28 138 38 L138 56 L24 56 Z" fill="#D9483B" stroke="#1C2029" stroke-width="2.2"/>',
      '<circle cx="48" cy="28" r="4" fill="#FAF7F0" stroke="#1C2029" stroke-width="2"/>',
      '<circle cx="81" cy="28" r="4" fill="#FAF7F0" stroke="#1C2029" stroke-width="2"/>',
      '<circle cx="114" cy="28" r="4" fill="#FAF7F0" stroke="#1C2029" stroke-width="2"/>',
      '<text x="81" y="47" text-anchor="middle" font-family="ui-monospace,Menlo,monospace" font-size="13" font-weight="800" fill="#FFFDF8">FRI</text>',
      '<text x="81" y="95" text-anchor="middle" font-family="ui-monospace,Menlo,monospace" font-size="25" font-weight="900" fill="#1C2029">18:55</text>',
      '<path d="M122 120 L138 104 L138 112 Q138 120 130 120 Z" fill="#EFE4CF" stroke="#1C2029" stroke-width="1.6"/>',
      '</g>',
      '<g>',
      '<rect x="156" y="28" width="84" height="58" rx="9" fill="#FFFDF8" stroke="#1C2029" stroke-width="2"/>',
      '<rect x="166" y="39" width="64" height="8" rx="4" fill="#EFE5D4"/>',
      '<rect x="166" y="39" width="46" height="8" rx="4" fill="#167F5C"/>',
      '<rect x="166" y="53" width="64" height="8" rx="4" fill="#EFE5D4"/>',
      '<rect x="166" y="53" width="54" height="8" rx="4" fill="#E09A20"/>',
      '<rect x="166" y="67" width="64" height="8" rx="4" fill="#EFE5D4"/>',
      '<rect x="166" y="67" width="38" height="8" rx="4" fill="#D9483B"/>',
      '</g>',
      '<g>',
      '<path d="M272 22 C269 30 276 35 272 42 M283 25 C280 32 287 37 283 44" fill="none" stroke="#9C8F7E" stroke-width="1.8" stroke-linecap="round"/>',
      '<line x1="279" y1="36" x2="274" y2="54" stroke="#167F5C" stroke-width="3" stroke-linecap="round"/>',
      '<polygon points="256,54 298,54 292,126 262,126" fill="#FFFDF8" stroke="#1C2029" stroke-width="2.2" stroke-linejoin="round"/>',
      '<polygon points="259,74 295,74 291,124 263,124" fill="#6D4128"/>',
      '<rect x="266" y="79" width="10" height="10" rx="2" fill="#D9B596" opacity="0.85"/>',
      '<rect x="280" y="84" width="9" height="9" rx="2" fill="#D9B596" opacity="0.75"/>',
      '<rect x="252" y="50" width="50" height="7" rx="3.5" fill="#F3ECE0" stroke="#1C2029" stroke-width="2"/>',
      '</g>',
      '<g transform="rotate(-4 102 158)">',
      '<rect x="46" y="136" width="110" height="44" rx="10" fill="#FDECEB" stroke="#D9483B" stroke-width="2.2"/>',
      '<circle cx="64" cy="158" r="9" fill="#D9483B"/>',
      '<path d="M60 154 L68 162 M68 154 L60 162" stroke="#FFFDF8" stroke-width="2.2" stroke-linecap="round"/>',
      '<line x1="80" y1="153" x2="142" y2="153" stroke="#9C3128" stroke-width="3.2" stroke-linecap="round"/>',
      '<line x1="80" y1="164" x2="124" y2="164" stroke="#D98B84" stroke-width="2.6" stroke-linecap="round"/>',
      '</g>',
      '<g transform="rotate(4 218 158)">',
      '<rect x="164" y="136" width="110" height="44" rx="10" fill="#E5F6EF" stroke="#167F5C" stroke-width="2.2"/>',
      '<circle cx="182" cy="158" r="9" fill="#167F5C"/>',
      '<path d="M178 158 L181 161 L187 154" fill="none" stroke="#FFFDF8" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>',
      '<line x1="198" y1="153" x2="258" y2="153" stroke="#126348" stroke-width="3.2" stroke-linecap="round"/>',
      '<line x1="198" y1="164" x2="242" y2="164" stroke="#6FB89D" stroke-width="2.6" stroke-linecap="round"/>',
      '</g>',
      '</svg>'
    ].join(""),

    circle: [
      '<svg viewBox="0 0 320 200" aria-hidden="true">',
      '<rect width="320" height="200" fill="#FFFBF2"/>',
      '<g stroke="#EFE5D2" stroke-width="1">',
      '<line x1="40" y1="0" x2="40" y2="200"/><line x1="80" y1="0" x2="80" y2="200"/>',
      '<line x1="120" y1="0" x2="120" y2="200"/><line x1="160" y1="0" x2="160" y2="200"/>',
      '<line x1="200" y1="0" x2="200" y2="200"/><line x1="240" y1="0" x2="240" y2="200"/>',
      '<line x1="280" y1="0" x2="280" y2="200"/>',
      '<line x1="0" y1="40" x2="320" y2="40"/><line x1="0" y1="80" x2="320" y2="80"/>',
      '<line x1="0" y1="120" x2="320" y2="120"/><line x1="0" y1="160" x2="320" y2="160"/>',
      '</g>',
      '<line x1="160" y1="14" x2="160" y2="186" stroke="#DFD3BE" stroke-width="1.4"/>',
      '<line x1="48" y1="100" x2="272" y2="100" stroke="#DFD3BE" stroke-width="1.4"/>',
      '<circle cx="160" cy="100" r="64" fill="none" stroke="#BDB4A4" stroke-width="2" stroke-dasharray="5 5"/>',
      '<path d="M160 36 C198 36 226 64 225 102 C224 136 198 164 162 164" fill="none" stroke="#167F5C" stroke-width="5" stroke-linecap="round"/>',
      '<path d="M162 164 C126 165 98 140 96 105" fill="none" stroke="#E09A20" stroke-width="5" stroke-linecap="round"/>',
      '<path d="M96 105 C94 74 114 48 142 39" fill="none" stroke="#D9483B" stroke-width="5" stroke-linecap="round"/>',
      '<path d="M142 39 C148 37 154 36 160 36" fill="none" stroke="#167F5C" stroke-width="5" stroke-linecap="round"/>',
      '<circle cx="160" cy="100" r="12" fill="#FDECEB"/>',
      '<circle cx="160" cy="100" r="5.5" fill="#D9483B" stroke="#1C2029" stroke-width="1.8"/>',
      '<g transform="rotate(-6 260 40)">',
      '<rect x="220" y="22" width="80" height="32" rx="8" fill="#E5F6EF" stroke="#167F5C" stroke-width="2"/>',
      '<text x="260" y="43" text-anchor="middle" font-family="ui-monospace,Menlo,monospace" font-size="16" font-weight="900" fill="#12684B">96.8%</text>',
      '</g>',
      '</svg>'
    ].join(""),

    inktown: [
      '<svg viewBox="0 0 320 200" aria-hidden="true">',
      '<rect width="320" height="200" fill="#EEF5F1"/>',
      '<circle cx="52" cy="40" r="24" fill="#FCF0D2"/>',
      '<ellipse cx="160" cy="172" rx="112" ry="15" fill="#D4E2DA"/>',
      '<polygon points="48,118 160,170 160,182 48,130" fill="#D8C8AC" stroke="#1C2029" stroke-width="2" stroke-linejoin="round"/>',
      '<polygon points="272,118 160,170 160,182 272,130" fill="#C4B08E" stroke="#1C2029" stroke-width="2" stroke-linejoin="round"/>',
      '<polygon points="160,64 272,118 160,170 48,118" fill="#F7F1E3" stroke="#1C2029" stroke-width="2.2" stroke-linejoin="round"/>',
      '<path d="M114 86 C138 100 144 126 196 153 L216 144 C166 118 160 94 134 77 Z" fill="#7AB8B2" stroke="#1C2029" stroke-width="1.8" stroke-linejoin="round"/>',
      '<path d="M150 116 Q165 103 180 116 L174 126 Q165 117 156 126 Z" fill="#FFFDF8" stroke="#1C2029" stroke-width="2" stroke-linejoin="round"/>',
      '<g>',
      '<polygon points="162,48 182,58 182,92 162,102 142,92 142,58" fill="#FFFDF8" stroke="#1C2029" stroke-width="2" stroke-linejoin="round"/>',
      '<polygon points="162,22 184,57 162,67 140,57" fill="#2E6F64" stroke="#1C2029" stroke-width="2" stroke-linejoin="round"/>',
      '<circle cx="162" cy="74" r="6" fill="#FEF4DF" stroke="#1C2029" stroke-width="1.6"/>',
      '<path d="M162 74 L162 70 M162 74 L165 75" stroke="#1C2029" stroke-width="1.5" stroke-linecap="round"/>',
      '</g>',
      '<g>',
      '<polygon points="94,96 124,82 148,94 148,122 118,136 94,124" fill="#FFFDF8" stroke="#1C2029" stroke-width="2" stroke-linejoin="round"/>',
      '<polygon points="90,98 122,72 152,92 118,108" fill="#D9483B" stroke="#1C2029" stroke-width="2" stroke-linejoin="round"/>',
      '<rect x="103" y="108" width="9" height="12" rx="1.5" fill="#FBE5BA" stroke="#1C2029" stroke-width="1.5"/>',
      '<rect x="128" y="106" width="10" height="14" rx="1.5" fill="#E8DFCE" stroke="#1C2029" stroke-width="1.5"/>',
      '</g>',
      '<g>',
      '<line x1="222" y1="108" x2="222" y2="124" stroke="#1C2029" stroke-width="2.6" stroke-linecap="round"/>',
      '<circle cx="222" cy="96" r="15" fill="#E5A92D" stroke="#1C2029" stroke-width="2"/>',
      '<circle cx="217" cy="91" r="4" fill="#FBE5BA" opacity="0.7"/>',
      '</g>',
      '<g>',
      '<line x1="128" y1="142" x2="128" y2="155" stroke="#1C2029" stroke-width="2.6" stroke-linecap="round"/>',
      '<circle cx="128" cy="132" r="13" fill="#2F8E6C" stroke="#1C2029" stroke-width="2"/>',
      '<circle cx="124" cy="128" r="3.5" fill="#A6DFC7" opacity="0.65"/>',
      '</g>',
      '</svg>'
    ].join(""),

    reflex: [
      '<svg viewBox="0 0 320 200" aria-hidden="true">',
      '<rect width="320" height="200" fill="#167F5C"/>',
      '<polygon points="0,0 218,0 112,200 0,200" fill="#D9483B"/>',
      '<line x1="218" y1="0" x2="112" y2="200" stroke="#FFFDF8" stroke-width="3.5"/>',
      '<rect x="20" y="20" width="70" height="26" rx="13" fill="rgba(255,253,248,0.2)" stroke="#FFFDF8" stroke-width="1.6"/>',
      '<text x="55" y="38" text-anchor="middle" font-family="ui-monospace,Menlo,monospace" font-size="13" font-weight="900" fill="#FFFDF8">WAIT</text>',
      '<rect x="234" y="22" width="64" height="28" rx="14" fill="#FFFDF8"/>',
      '<text x="266" y="41" text-anchor="middle" font-family="ui-monospace,Menlo,monospace" font-size="14" font-weight="900" fill="#146E50">GO!</text>',
      '<path d="M18 104 L98 104 L118 82 L138 128 L164 56 L186 122 L206 96 L224 104 L302 104" fill="none" stroke="#FFFDF8" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>',
      '<circle cx="164" cy="56" r="7" fill="#FEF4DF" stroke="#1C2029" stroke-width="2.2"/>',
      '<rect x="22" y="150" width="276" height="34" rx="12" fill="#FFFDF8" stroke="#1C2029" stroke-width="2"/>',
      '<g font-family="ui-monospace,Menlo,monospace" font-size="9.5" font-weight="800" text-anchor="middle">',
      '<rect x="29" y="157" width="48" height="20" rx="7" fill="#E5F6EF" stroke="#167F5C" stroke-width="1.2"/><text x="53" y="170.5" fill="#136B4E">R1 184</text>',
      '<rect x="82" y="157" width="48" height="20" rx="7" fill="#FAF7F0" stroke="#DFD3BE" stroke-width="1.2"/><text x="106" y="170.5" fill="#1C2029">R2 198</text>',
      '<rect x="135" y="157" width="48" height="20" rx="7" fill="#FAF7F0" stroke="#DFD3BE" stroke-width="1.2"/><text x="159" y="170.5" fill="#1C2029">R3 191</text>',
      '<rect x="188" y="157" width="48" height="20" rx="7" fill="#FDECEB" stroke="#D9483B" stroke-width="1.2"/><text x="212" y="170.5" fill="#C73A2E">R4 ...</text>',
      '<rect x="241" y="157" width="50" height="20" rx="7" fill="#F3ECE0" stroke="#DFD3BE" stroke-width="1.2"/><text x="266" y="170.5" fill="#7B7166">R5 --</text>',
      '</g>',
      '</svg>'
    ].join(""),

    coffee: [
      '<svg viewBox="0 0 320 200" aria-hidden="true">',
      '<rect width="320" height="200" fill="#F8EFE2"/>',
      '<rect x="0" y="168" width="320" height="32" fill="#EADAC2"/>',
      '<line x1="0" y1="168" x2="320" y2="168" stroke="#1C2029" stroke-width="2"/>',
      '<g transform="rotate(-24 252 54)">',
      '<path d="M228 34 L274 34 L282 78 L220 78 Z" fill="#262A34" stroke="#1C2029" stroke-width="2.2" stroke-linejoin="round"/>',
      '<path d="M276 42 C294 42 294 70 279 70" fill="none" stroke="#262A34" stroke-width="4.5" stroke-linecap="round"/>',
      '<path d="M224 68 C206 66 202 48 188 44" fill="none" stroke="#262A34" stroke-width="5" stroke-linecap="round"/>',
      '<rect x="234" y="28" width="34" height="6" rx="3" fill="#3B414F" stroke="#1C2029" stroke-width="1.8"/>',
      '<circle cx="251" cy="24" r="4.5" fill="#C47A0A" stroke="#1C2029" stroke-width="1.8"/>',
      '</g>',
      '<path d="M188 68 Q174 96 174 128" fill="none" stroke="#9B5021" stroke-width="5" stroke-linecap="round"/>',
      '<path d="M188 68 Q175 96 175 126" fill="none" stroke="#D99B58" stroke-width="1.6" stroke-linecap="round"/>',
      '<g>',
      '<path d="M226 112 C246 112 246 150 223 150" fill="none" stroke="#1C2029" stroke-width="3.2" stroke-linecap="round"/>',
      '<path d="M126 94 L224 94 L217 162 Q216 172 204 172 L146 172 Q134 172 133 162 Z" fill="#FFFDF8" stroke="#1C2029" stroke-width="2.4" stroke-linejoin="round"/>',
      '<path d="M131 124 Q152 119 175 124 T219 124 L215 161 Q214 169 203 169 L147 169 Q136 169 135 161 Z" fill="#633419"/>',
      '<path d="M132 138 Q154 134 175 138 T217 138 L215 161 Q214 169 203 169 L147 169 Q136 169 135 161 Z" fill="#4A2510"/>',
      '<path d="M131 124 Q152 118 175 123 T219 123 L219 129 Q198 133 175 128 T131 129 Z" fill="#E8C796"/>',
      '<line x1="142" y1="106" x2="144" y2="156" stroke="#FFFDF8" stroke-width="2.4" stroke-linecap="round" opacity="0.65"/>',
      '</g>',
      '<rect x="20" y="106" width="76" height="26" rx="13" fill="#D9483B" stroke="#1C2029" stroke-width="1.8"/>',
      '<text x="58" y="124" text-anchor="middle" font-family="ui-monospace,Menlo,monospace" font-size="13.5" font-weight="900" fill="#FFFDF8">75.0%</text>',
      '<line x1="98" y1="119" x2="226" y2="119" stroke="#D9483B" stroke-width="2.2" stroke-dasharray="5 4"/>',
      '<path d="M148 72 C145 64 152 60 148 52 M162 68 C159 61 166 57 162 49" fill="none" stroke="#B6A38C" stroke-width="1.8" stroke-linecap="round"/>',
      '</svg>'
    ].join(""),

    blind10: [
      '<svg viewBox="0 0 320 200" aria-hidden="true">',
      '<rect width="320" height="200" fill="#F5EFE4"/>',
      '<rect x="136" y="12" width="48" height="14" rx="5" fill="#D6C7AE" stroke="#1C2029" stroke-width="2"/>',
      '<rect x="24" y="24" width="272" height="156" rx="18" fill="#1F2430" stroke="#1C2029" stroke-width="2.6"/>',
      '<rect x="34" y="34" width="252" height="136" rx="12" fill="#252B39" stroke="#3B4356" stroke-width="1.5"/>',
      '<rect x="48" y="48" width="224" height="10" rx="5" fill="#363E50"/>',
      '<rect x="48" y="48" width="74" height="10" rx="5" fill="#E8A628"/>',
      '<line x1="122" y1="45" x2="122" y2="61" stroke="#FAF7F0" stroke-width="1.8" stroke-linecap="round"/>',
      '<text x="122" y="43" text-anchor="middle" font-family="ui-monospace,Menlo,monospace" font-size="9.5" font-weight="800" fill="#E8A628">3.0s</text>',
      '<text x="156" y="118" text-anchor="middle" font-family="ui-monospace,Menlo,monospace" font-size="46" font-weight="900" letter-spacing="1" fill="#FAF7F0">10.00</text>',
      '<rect x="160" y="79" width="112" height="48" rx="9" fill="#2E3546" fill-opacity="0.97" stroke="#646F87" stroke-width="1.5" stroke-dasharray="4 3"/>',
      '<text x="216" y="109" text-anchor="middle" font-family="ui-monospace,Menlo,monospace" font-size="14" font-weight="800" fill="#F3ECE0">BLIND ??</text>',
      '<g>',
      '<circle cx="116" cy="148" r="4.5" fill="#E8A628"/>',
      '<circle cx="138" cy="148" r="4.5" fill="#E8A628"/>',
      '<circle cx="160" cy="148" r="4.5" fill="#E8A628"/>',
      '<circle cx="182" cy="148" r="4.5" fill="#464F63"/>',
      '<circle cx="204" cy="148" r="4.5" fill="#464F63"/>',
      '</g>',
      '</svg>'
    ].join(""),

    cake: [
      '<svg viewBox="0 0 320 200" aria-hidden="true">',
      '<rect width="320" height="200" fill="#FDF2EC"/>',
      '<circle cx="160" cy="108" r="76" fill="#E9CBA0" stroke="#1C2029" stroke-width="2.2"/>',
      '<circle cx="160" cy="108" r="64" fill="#F4DFC0" stroke="#D5B17E" stroke-width="1.5"/>',
      '<g transform="translate(-5,-2)">',
      '<path d="M108 118 Q108 66 156 60 L156 152 Q112 150 108 118 Z" fill="#FFF8EE" stroke="#1C2029" stroke-width="2.2" stroke-linejoin="round"/>',
      '<path d="M111 102 L156 102 L156 112 L110 112 Z" fill="#F29B95"/>',
      '<path d="M112 122 L156 122 L156 132 L114 132 Z" fill="#F4D3A1"/>',
      '<circle cx="134" cy="82" r="10" fill="#D9483B" stroke="#1C2029" stroke-width="1.8"/>',
      '<path d="M129 73 Q134 67 139 73" fill="none" stroke="#167F5C" stroke-width="2.4" stroke-linecap="round"/>',
      '</g>',
      '<g transform="translate(5,2)">',
      '<path d="M164 60 Q212 66 212 118 Q208 150 164 152 Z" fill="#FFF8EE" stroke="#1C2029" stroke-width="2.2" stroke-linejoin="round"/>',
      '<path d="M164 102 L209 102 L210 112 L164 112 Z" fill="#F29B95"/>',
      '<path d="M164 122 L208 122 L206 132 L164 132 Z" fill="#F4D3A1"/>',
      '<circle cx="186" cy="84" r="10" fill="#D9483B" stroke="#1C2029" stroke-width="1.8"/>',
      '<path d="M181 75 Q186 69 191 75" fill="none" stroke="#167F5C" stroke-width="2.4" stroke-linecap="round"/>',
      '</g>',
      '<line x1="168" y1="22" x2="152" y2="184" stroke="#D9483B" stroke-width="3" stroke-linecap="round" stroke-dasharray="7 5"/>',
      '<rect x="18" y="34" width="68" height="28" rx="14" fill="#FFFDF8" stroke="#167F5C" stroke-width="2"/>',
      '<text x="52" y="53" text-anchor="middle" font-family="ui-monospace,Menlo,monospace" font-size="13.5" font-weight="900" fill="#136B4E">50.0%</text>',
      '<rect x="234" y="138" width="68" height="28" rx="14" fill="#FFFDF8" stroke="#167F5C" stroke-width="2"/>',
      '<text x="268" y="157" text-anchor="middle" font-family="ui-monospace,Menlo,monospace" font-size="13.5" font-weight="900" fill="#136B4E">50.0%</text>',
      '</svg>'
    ].join(""),

    hue: [
      '<svg viewBox="0 0 320 200" aria-hidden="true">',
      '<rect width="320" height="200" fill="#F8F3EA"/>',
      '<rect x="52" y="18" width="216" height="10" rx="5" fill="#EAE0CE" stroke="#1C2029" stroke-width="1.5"/>',
      '<rect x="53" y="19" width="154" height="8" rx="4" fill="#D9483B"/>',
      '<rect x="92" y="38" width="136" height="142" rx="14" fill="#FFFDF8" stroke="#1C2029" stroke-width="2.2"/>',
      '<g>',
      '<rect x="103" y="49" width="24" height="26" rx="5" fill="#C96A52"/>',
      '<rect x="133" y="49" width="24" height="26" rx="5" fill="#C96A52"/>',
      '<rect x="163" y="49" width="24" height="26" rx="5" fill="#C96A52"/>',
      '<rect x="193" y="49" width="24" height="26" rx="5" fill="#C96A52"/>',
      '<rect x="103" y="81" width="24" height="26" rx="5" fill="#C96A52"/>',
      '<rect x="133" y="81" width="24" height="26" rx="5" fill="#C96A52"/>',
      '<rect x="163" y="81" width="24" height="26" rx="5" fill="#F29E72" stroke="#1C2029" stroke-width="1.8"/>',
      '<polygon points="175,86 182,94 175,102 168,94" fill="none" stroke="#FFFDF8" stroke-width="2"/>',
      '<rect x="193" y="81" width="24" height="26" rx="5" fill="#C96A52"/>',
      '<rect x="103" y="113" width="24" height="26" rx="5" fill="#C96A52"/>',
      '<rect x="133" y="113" width="24" height="26" rx="5" fill="#C96A52"/>',
      '<rect x="163" y="113" width="24" height="26" rx="5" fill="#C96A52"/>',
      '<rect x="193" y="113" width="24" height="26" rx="5" fill="#C96A52"/>',
      '<rect x="103" y="145" width="24" height="26" rx="5" fill="#C96A52"/>',
      '<rect x="133" y="145" width="24" height="26" rx="5" fill="#C96A52"/>',
      '<rect x="163" y="145" width="24" height="26" rx="5" fill="#C96A52"/>',
      '<rect x="193" y="145" width="24" height="26" rx="5" fill="#C96A52"/>',
      '</g>',
      '<text x="278" y="27" text-anchor="start" font-family="ui-monospace,Menlo,monospace" font-size="11" font-weight="800" fill="#7B7166">45s</text>',
      '</svg>'
    ].join("")
  };

  const UI_ICONS = {
    shuffle: '<svg class="pf-ico pf-ico-sm" viewBox="0 0 24 24" aria-hidden="true"><polyline points="16 3 21 3 21 8"/><line x1="4" y1="20" x2="21" y2="3"/><polyline points="21 16 21 21 16 21"/><line x1="15" y1="15" x2="21" y2="21"/><line x1="4" y1="4" x2="9" y2="9"/></svg>',
    chevLeft: '<svg class="pf-ico pf-ico-sm" viewBox="0 0 24 24" aria-hidden="true"><path d="m15 18-6-6 6-6"/></svg>',
    chevRight: '<svg class="pf-ico pf-ico-sm" viewBox="0 0 24 24" aria-hidden="true"><path d="m9 18 6-6-6-6"/></svg>',
    grid: '<svg class="pf-ico pf-ico-sm" viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/></svg>'
  };

  const GAMES = [
    {
      key: "pelican",
      title: "鹈鹕骑车平衡",
      category: "physics",
      desc: "抗侧风稳住重心，看呆萌鹈鹕能骑多远",
      dailyGoal: "今日目标：顶住变向侧风，一口气稳骑突破 140 m！"
    },
    {
      key: "office",
      title: "60秒打工人生存",
      category: "craft",
      desc: "6 轮荒诞职场事件，测出你的隐藏打工人人格",
      dailyGoal: "今日目标：守住理智与存款，解锁隐藏 S 级职场人格！"
    },
    {
      key: "circle",
      title: "完美画圆挑战",
      category: "physics",
      desc: "围绕中心红点一笔画圆，实测人形圆规圆度",
      dailyGoal: "今日目标：一笔收口不停顿，冲刺 95.0% 人形圆规评级！"
    },
    {
      key: "inktown",
      title: "手绘微缩造景",
      category: "craft",
      desc: "7×7 等距手绘线稿小城，一键导出高清壁纸",
      dailyGoal: "今日目标：在 7×7 岛屿铺设书店与拱桥，定格今日小城！"
    },
    {
      key: "reflex",
      title: "毫秒反应力测试",
      category: "reflex",
      desc: "5 轮随机延时防预判，红转绿瞬间极限出手",
      dailyGoal: "今日目标：5 轮零抢跑稳住心态，平均耗时冲进 220 ms！"
    },
    {
      key: "coffee",
      title: "精准手冲咖啡",
      category: "physics",
      desc: "预判 0.22 秒水柱惯性，精准停在虚线刻度",
      dailyGoal: "今日目标：预判水柱下落惯性，三轮综合冲上 95.0%！"
    },
    {
      key: "blind10",
      title: "10秒盲按停表",
      category: "reflex",
      desc: "3 秒后遮罩隐藏走表，全凭心算卡点 10.00 秒",
      dailyGoal: "今日目标：稳住心算节拍，把盲停误差压进 ±100 ms 内！"
    },
    {
      key: "cake",
      title: "一刀平分蛋糕",
      category: "physics",
      desc: "3 轮不规则甜点挑战，一笔拉刀切出 50/50 端水",
      dailyGoal: "今日目标：找准甜点重心一刀平分，三轮平均冲上 96.0%！"
    },
    {
      key: "hue",
      title: "色感鹰眼辨色",
      category: "reflex",
      desc: "45 秒找出唯一异色块，网格升阶点错倒扣 2 秒",
      dailyGoal: "今日目标：45 秒稳准狠连击冲关，突破 20 关设计师鹰眼！"
    }
  ];

  const GAME_MAP = Object.create(null);
  GAMES.forEach(function (g, idx) {
    g.index = idx;
    GAME_MAP[g.key] = g;
  });

  let mode = "hub";
  let currentGame = "pelican";
  let activeCategory = "all";
  let quickMenuOpen = false;
  let dailyGameKey = "pelican";
  let dailyDateLabel = "";

  let hubEl = null;
  let stageDockEl = null;
  let backHubBtn = null;
  let quickSwitchBtn = null;
  let quickSwitchLabel = null;
  let quickMenuEl = null;
  let topSoundBtn = null;

  function getAppBridge() {
    return typeof window !== "undefined" ? window.__PLAYFORGE_APP__ || null : null;
  }

  function safeRead(key) {
    const app = getAppBridge();
    if (app && typeof app.safeStorageGet === "function") {
      return app.safeStorageGet(key, null);
    }
    try {
      return window.localStorage.getItem(key);
    } catch (_) {
      return null;
    }
  }

  function parseJsonSafe(raw) {
    if (!raw || typeof raw !== "string") return null;
    try {
      return JSON.parse(raw);
    } catch (_) {
      return null;
    }
  }

  function escapeHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function getLocalDateParts() {
    const d = new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return { iso: y + "-" + m + "-" + day, short: m + "/" + day };
  }

  function pickDailyGameKey(isoDate) {
    let hash = 2166136261;
    for (let i = 0; i < isoDate.length; i++) {
      hash ^= isoDate.charCodeAt(i);
      hash = Math.imul(hash, 16777619);
    }
    const idx = (hash >>> 0) % GAMES.length;
    return GAMES[idx].key;
  }

  function readGameRecord(key) {
    if (key === "pelican") {
      const raw = safeRead("pf_pelican_best");
      const n = Number(raw);
      if (raw !== null && raw !== "" && Number.isFinite(n) && n > 0) {
        return { played: true, text: "BEST " + Math.round(n) + " m" };
      }
      return { played: false, text: "待挑战" };
    }

    if (key === "office") {
      const parsed = parseJsonSafe(safeRead("pf_office_best"));
      if (parsed && Number.isFinite(Number(parsed.score)) && parsed.tier) {
        return { played: true, text: String(parsed.tier) + " 级 · " + Math.round(Number(parsed.score)) + " 分" };
      }
      return { played: false, text: "待挑战" };
    }

    if (key === "circle") {
      const raw = safeRead("pf_circle_best");
      const n = Number(raw);
      if (raw !== null && raw !== "" && Number.isFinite(n) && n > 0) {
        return { played: true, text: "BEST " + n.toFixed(1) + "%" };
      }
      return { played: false, text: "待挑战" };
    }

    if (key === "inktown") {
      const parsed = parseJsonSafe(safeRead("pf_inktown_state"));
      if (parsed && parsed.saved === true && Array.isArray(parsed.grid)) {
        let count = 0;
        for (let i = 0; i < parsed.grid.length; i++) {
          const row = parsed.grid[i];
          if (Array.isArray(row)) {
            for (let j = 0; j < row.length; j++) {
              if (row[j]) count++;
            }
          } else if (row) {
            count++;
          }
        }
        const proParsed = parseJsonSafe(safeRead("pf_inktown_pro"));
        const isPro = Boolean(proParsed && proParsed.unlocked === true);
        return { played: true, text: "已建 " + count + "/49 格" + (isPro ? " ★" : "") };
      }
      return { played: false, text: "待挑战" };
    }

    if (key === "reflex") {
      const raw = safeRead("pf_reflex_best");
      const n = Number(raw);
      if (raw !== null && raw !== "" && Number.isFinite(n) && n > 0) {
        return { played: true, text: "BEST " + Math.round(n) + " ms" };
      }
      return { played: false, text: "待挑战" };
    }

    if (key === "coffee") {
      const raw = safeRead("pf_coffee_best");
      const n = Number(raw);
      if (raw !== null && raw !== "" && Number.isFinite(n) && n > 0) {
        return { played: true, text: "BEST " + n.toFixed(1) + "%" };
      }
      return { played: false, text: "待挑战" };
    }

    if (key === "blind10") {
      const raw = safeRead("pf_blind10_best");
      const n = Number(raw);
      if (raw !== null && raw !== "" && Number.isFinite(n) && n >= 0) {
        return { played: true, text: "BEST ±" + Math.round(n) + " ms" };
      }
      return { played: false, text: "待挑战" };
    }

    if (key === "cake") {
      const raw = safeRead("pf_cake_best");
      const n = Number(raw);
      if (raw !== null && raw !== "" && Number.isFinite(n) && n > 0) {
        return { played: true, text: "BEST " + n.toFixed(1) + "%" };
      }
      return { played: false, text: "待挑战" };
    }

    if (key === "hue") {
      const raw = safeRead("pf_hue_best");
      const n = Number(raw);
      if (raw !== null && raw !== "" && Number.isFinite(n) && n > 0) {
        return { played: true, text: "BEST " + Math.round(n) + " 关" };
      }
      return { played: false, text: "待挑战" };
    }

    return { played: false, text: "待挑战" };
  }

  function readAllRecords() {
    const map = Object.create(null);
    let playedCount = 0;
    for (let i = 0; i < GAMES.length; i++) {
      const g = GAMES[i];
      const rec = readGameRecord(g.key);
      map[g.key] = rec;
      if (rec.played) playedCount++;
    }
    return { map: map, playedCount: playedCount };
  }

  function isGameControlKey(e) {
    const key = e.key || "";
    const code = e.code || "";
    return (
      key === " " ||
      code === "Space" ||
      key === "Enter" ||
      key === "ArrowLeft" ||
      key === "ArrowRight" ||
      key === "ArrowUp" ||
      key === "ArrowDown" ||
      key === "a" ||
      key === "A" ||
      key === "d" ||
      key === "D"
    );
  }

  function syncTopSoundBtn(muted) {
    if (!topSoundBtn) return;
    const isMuted = Boolean(muted);
    topSoundBtn.classList.toggle("is-muted", isMuted);
    topSoundBtn.setAttribute("aria-pressed", isMuted ? "true" : "false");
    topSoundBtn.dataset.muted = isMuted ? "1" : "0";
    const tip = isMuted ? "切换复古音效（当前静音）" : "切换复古音效（当前开启）";
    topSoundBtn.title = tip;
    topSoundBtn.setAttribute("aria-label", tip);
    const onIcon = topSoundBtn.querySelector(".pf-ico-sound-on");
    const offIcon = topSoundBtn.querySelector(".pf-ico-sound-off");
    if (onIcon) onIcon.hidden = isMuted;
    if (offIcon) offIcon.hidden = !isMuted;
  }

  function renderHubMarkup() {
    if (!hubEl) return;
    const snapshot = readAllRecords();
    const dailyGame = GAME_MAP[dailyGameKey] || GAMES[0];
    const dailyRec = snapshot.map[dailyGame.key];

    const lampsHtml = GAMES.map(function (g) {
      const lit = snapshot.map[g.key].played;
      return '<span class="pf-lamp' + (lit ? " is-lit" : "") + '" data-lamp="' + g.key + '" title="' + escapeHtml(g.title) + (lit ? "（已探索）" : "（待挑战）") + '"></span>';
    }).join("");

    const filterHtml = CATEGORIES.map(function (cat) {
      const pressed = activeCategory === cat.id;
      return (
        '<button type="button" class="pf-filter-pill" data-filter="' + cat.id + '" aria-pressed="' + (pressed ? "true" : "false") + '">' +
          escapeHtml(cat.label) + " (" + cat.count + ")" +
        "</button>"
      );
    }).join("");

    const cardsHtml = GAMES.map(function (g) {
      const rec = snapshot.map[g.key];
      const hiddenAttr = activeCategory !== "all" && g.category !== activeCategory ? " hidden" : "";
      const catLabel = CATEGORY_LABELS[g.category] || "";
      return (
        '<button type="button" class="pf-cartridge" data-game="' + g.key + '" data-category="' + g.category + '"' + hiddenAttr + '>' +
          '<div class="pf-cart-art">' + (SVG_COVERS[g.key] || "") + "</div>" +
          '<div class="pf-cart-body">' +
            '<div class="pf-cart-top">' +
              '<h3 class="pf-cart-title">' + escapeHtml(g.title) + "</h3>" +
              '<span class="pf-cart-cat" data-cat="' + g.category + '">' + escapeHtml(catLabel) + "</span>" +
            "</div>" +
            '<p class="pf-cart-desc">' + escapeHtml(g.desc) + "</p>" +
            '<div class="pf-cart-foot">' +
              '<span class="pf-best-pill ' + (rec.played ? "is-recorded" : "is-idle") + '" data-card-best="' + g.key + '">' + escapeHtml(rec.text) + "</span>" +
              '<span class="pf-cart-go" aria-hidden="true">开玩 →</span>' +
            "</div>" +
          "</div>" +
        "</button>"
      );
    }).join("");

    hubEl.innerHTML =
      '<div class="pf-hub-head">' +
        '<div class="pf-hub-title-group">' +
          '<h1 class="pf-hub-title">九款纯离线创意工坊</h1>' +
          '<p class="pf-hub-subtitle">即点即玩 · 一键生成 3:4 小红书成绩海报</p>' +
        "</div>" +
        '<div class="pf-hub-progress" aria-label="探索进度">' +
          '<span>已探索 <span class="pf-hub-progress-num" id="pfHubProgressNum">' + snapshot.playedCount + " / 9</span></span>" +
          '<span class="pf-lamp-strip" id="pfHubLampStrip" aria-hidden="true">' + lampsHtml + "</span>" +
        "</div>" +
      "</div>" +
      '<div class="pf-spotlight" id="pfDailySpotlight">' +
        '<div class="pf-spot-main">' +
          '<div class="pf-spot-thumb">' + (SVG_COVERS[dailyGame.key] || "") + "</div>" +
          '<div class="pf-spot-copy">' +
            '<div class="pf-spot-meta">' +
              '<span class="pf-spot-badge">今日挑战 · ' + escapeHtml(dailyDateLabel) + "</span>" +
              '<h2 class="pf-spot-name">' + escapeHtml(dailyGame.title) + "</h2>" +
              '<span class="pf-best-pill ' + (dailyRec.played ? "is-recorded" : "is-idle") + '" id="pfSpotBest">' + escapeHtml(dailyRec.text) + "</span>" +
            "</div>" +
            '<p class="pf-spot-goal">' + escapeHtml(dailyGame.dailyGoal) + "</p>" +
          "</div>" +
        "</div>" +
        '<div class="pf-spot-actions">' +
          '<button type="button" class="pf-spot-play" id="pfSpotPlayBtn" data-spot-game="' + dailyGame.key + '">立即开玩 →</button>' +
          '<button type="button" class="pf-spot-random" id="pfSpotRandomBtn">' + UI_ICONS.shuffle + "<span>随机来一款</span></button>" +
        "</div>" +
      "</div>" +
      '<div class="pf-filter-bar" id="pfFilterBar" role="group" aria-label="游戏分类筛选">' + filterHtml + "</div>" +
      '<div class="pf-cartridge-grid" id="pfCartridgeGrid">' + cardsHtml + "</div>";

    const spotPlay = hubEl.querySelector("#pfSpotPlayBtn");
    if (spotPlay) {
      spotPlay.addEventListener("click", function () {
        enterStage(dailyGame.key);
      });
    }

    const spotRandom = hubEl.querySelector("#pfSpotRandomBtn");
    if (spotRandom) {
      spotRandom.addEventListener("click", function () {
        const snap = readAllRecords();
        const unplayed = GAMES.filter(function (g) { return !snap.map[g.key].played; });
        const pool = unplayed.length > 0 ? unplayed : GAMES;
        const picked = pool[Math.floor(Math.random() * pool.length)] || GAMES[0];
        enterStage(picked.key);
      });
    }

    hubEl.querySelectorAll("[data-filter]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        const nextCat = btn.getAttribute("data-filter") || "all";
        applyCategoryFilter(nextCat);
      });
    });

    hubEl.querySelectorAll(".pf-cartridge[data-game]").forEach(function (card) {
      card.addEventListener("click", function () {
        const gKey = card.getAttribute("data-game");
        if (gKey && GAME_MAP[gKey]) {
          enterStage(gKey);
        }
      });
    });
  }

  function applyCategoryFilter(catId) {
    activeCategory = catId || "all";
    if (!hubEl) return;
    hubEl.querySelectorAll("[data-filter]").forEach(function (btn) {
      const pressed = btn.getAttribute("data-filter") === activeCategory;
      btn.setAttribute("aria-pressed", pressed ? "true" : "false");
    });
    hubEl.querySelectorAll(".pf-cartridge[data-category]").forEach(function (card) {
      const cardCat = card.getAttribute("data-category");
      card.hidden = activeCategory !== "all" && cardCat !== activeCategory;
    });
  }

  function findNextRecommendedGame(curKey, recordMap) {
    const cur = GAME_MAP[curKey] || GAMES[0];
    const total = GAMES.length;
    for (let step = 1; step < total; step++) {
      const candidate = GAMES[(cur.index + step) % total];
      if (!recordMap[candidate.key].played) {
        return { game: candidate, unplayed: true };
      }
    }
    return { game: GAMES[(cur.index + 1) % total], unplayed: false };
  }

  function renderStageDock() {
    if (!stageDockEl) return;
    const snap = readAllRecords();
    const cur = GAME_MAP[currentGame] || GAMES[0];
    const prevGame = GAMES[(cur.index - 1 + GAMES.length) % GAMES.length];
    const nextPick = findNextRecommendedGame(cur.key, snap.map);
    const nextGame = nextPick.game;
    const nextLabel = nextPick.unplayed ? "未挑战推荐" : "下一款推荐";

    stageDockEl.innerHTML =
      '<button type="button" class="pf-dock-btn pf-dock-prev" data-dock-game="' + prevGame.key + '">' +
        UI_ICONS.chevLeft +
        '<span class="pf-dock-copy">' +
          '<span class="pf-dock-kicker">上一款</span>' +
          '<span class="pf-dock-name">' + escapeHtml(prevGame.title) + "</span>" +
        "</span>" +
      "</button>" +
      '<button type="button" class="pf-dock-btn pf-dock-hub" id="pfDockHubBtn">' +
        UI_ICONS.grid +
        '<span>返回大厅</span>' +
        '<span class="pf-dock-hub-num">' + snap.playedCount + "/9</span>" +
      "</button>" +
      '<button type="button" class="pf-dock-btn pf-dock-next' + (nextPick.unplayed ? " is-unplayed" : "") + '" data-dock-game="' + nextGame.key + '">' +
        '<span class="pf-dock-copy">' +
          '<span class="pf-dock-kicker">' + escapeHtml(nextLabel) + "</span>" +
          '<span class="pf-dock-name">' + escapeHtml(nextGame.title) + "</span>" +
        "</span>" +
        UI_ICONS.chevRight +
      "</button>";

    const hubBtn = stageDockEl.querySelector("#pfDockHubBtn");
    if (hubBtn) {
      hubBtn.addEventListener("click", enterHub);
    }

    stageDockEl.querySelectorAll("[data-dock-game]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        const gKey = btn.getAttribute("data-dock-game");
        if (gKey && GAME_MAP[gKey]) {
          enterStage(gKey);
        }
      });
    });
  }

  function renderQuickMenu() {
    if (!quickMenuEl) return;
    const snap = readAllRecords();

    const rowsHtml = GAMES.map(function (g) {
      const rec = snap.map[g.key];
      const isCur = mode === "stage" && currentGame === g.key;
      const cls = "pf-qm-item" + (isCur ? " is-active" : "") + (rec.played ? " is-done" : "");
      return (
        '<button type="button" class="' + cls + '" role="menuitem" data-qm-game="' + g.key + '">' +
          '<span class="pf-qm-left">' +
            '<span class="pf-qm-dot" aria-hidden="true"></span>' +
            '<span class="pf-qm-text">' +
              '<span class="pf-qm-name">' + escapeHtml(g.title) + "</span>" +
              '<span class="pf-qm-cat">' + escapeHtml(CATEGORY_LABELS[g.category] || "") + "</span>" +
            "</span>" +
          "</span>" +
          '<span class="pf-qm-best' + (rec.played ? " is-recorded" : "") + '">' + escapeHtml(rec.text) + "</span>" +
        "</button>"
      );
    }).join("");

    quickMenuEl.innerHTML =
      '<div class="pf-qm-head">' +
        '<span>快速切换小游戏</span>' +
        '<span class="pf-qm-count">已探索 ' + snap.playedCount + " / 9</span>" +
      "</div>" +
      '<div class="pf-qm-list">' + rowsHtml + "</div>" +
      '<div class="pf-qm-foot">' +
        '<button type="button" class="pf-qm-hub-btn" id="pfQmHubBtn">' + UI_ICONS.grid + "<span>返回游戏大厅</span></button>" +
      "</div>";

    quickMenuEl.querySelectorAll("[data-qm-game]").forEach(function (item) {
      item.addEventListener("click", function () {
        const gKey = item.getAttribute("data-qm-game");
        if (gKey && GAME_MAP[gKey]) {
          enterStage(gKey);
        }
      });
    });

    const qmHubBtn = quickMenuEl.querySelector("#pfQmHubBtn");
    if (qmHubBtn) {
      qmHubBtn.addEventListener("click", enterHub);
    }
  }

  function refreshAllProgressAndBadges() {
    const snap = readAllRecords();

    if (hubEl) {
      const numEl = hubEl.querySelector("#pfHubProgressNum");
      if (numEl) numEl.textContent = snap.playedCount + " / 9";

      hubEl.querySelectorAll("[data-lamp]").forEach(function (lamp) {
        const k = lamp.getAttribute("data-lamp");
        const g = GAME_MAP[k];
        const lit = Boolean(k && snap.map[k] && snap.map[k].played);
        lamp.classList.toggle("is-lit", lit);
        if (g) lamp.title = g.title + (lit ? "（已探索）" : "（待挑战）");
      });

      hubEl.querySelectorAll("[data-card-best]").forEach(function (pill) {
        const k = pill.getAttribute("data-card-best");
        const rec = (k && snap.map[k]) || { played: false, text: "待挑战" };
        pill.textContent = rec.text;
        pill.classList.toggle("is-recorded", rec.played);
        pill.classList.toggle("is-idle", !rec.played);
      });

      const spotBest = hubEl.querySelector("#pfSpotBest");
      const dailyRec = snap.map[dailyGameKey] || { played: false, text: "待挑战" };
      if (spotBest) {
        spotBest.textContent = dailyRec.text;
        spotBest.classList.toggle("is-recorded", dailyRec.played);
        spotBest.classList.toggle("is-idle", !dailyRec.played);
      }
    }

    if (mode === "stage") {
      renderStageDock();
    }

    if (quickMenuOpen) {
      renderQuickMenu();
    }
  }

  function openQuickMenu() {
    if (!quickMenuEl || !quickSwitchBtn) return;
    const app = getAppBridge();
    if (app && typeof app.pauseActiveTimers === "function") {
      app.pauseActiveTimers();
    }
    quickMenuOpen = true;
    document.body.dataset.pfOverlayOpen = "1";
    quickSwitchBtn.setAttribute("aria-expanded", "true");
    renderQuickMenu();
    quickMenuEl.hidden = false;
    const activeItem = quickMenuEl.querySelector(".pf-qm-item.is-active") || quickMenuEl.querySelector(".pf-qm-item");
    if (activeItem && typeof activeItem.focus === "function") {
      try {
        activeItem.focus({ preventScroll: true });
      } catch (_) {}
    }
  }

  function closeQuickMenu(restoreFocus) {
    if (!quickMenuOpen && (!quickMenuEl || quickMenuEl.hidden)) return;
    quickMenuOpen = false;
    if (document.body && document.body.dataset) {
      delete document.body.dataset.pfOverlayOpen;
    }
    if (quickMenuEl) quickMenuEl.hidden = true;
    if (quickSwitchBtn) {
      quickSwitchBtn.setAttribute("aria-expanded", "false");
      if (restoreFocus && typeof quickSwitchBtn.focus === "function") {
        try {
          quickSwitchBtn.focus();
        } catch (_) {}
      }
    }
  }

  function enterHub() {
    closeQuickMenu(false);
    const app = getAppBridge();
    if (app && typeof app.closePosterModal === "function") {
      app.closePosterModal();
    }
    mode = "hub";
    document.body.classList.add("pf-v3-ready");
    document.body.dataset.pfMode = "hub";
    delete document.body.dataset.pfOverlayOpen;
    if (app && typeof app.switchTab === "function") {
      app.switchTab("hub");
    }
    if (hubEl) hubEl.hidden = false;
    if (stageDockEl) stageDockEl.hidden = true;
    if (backHubBtn) backHubBtn.hidden = true;
    if (quickSwitchBtn) quickSwitchBtn.hidden = true;
    refreshAllProgressAndBadges();
    try {
      window.scrollTo({ top: 0, behavior: "auto" });
    } catch (_) {
      window.scrollTo(0, 0);
    }
  }

  function enterStage(gameKey) {
    const target = GAME_MAP[gameKey] ? gameKey : "pelican";
    closeQuickMenu(false);
    const app = getAppBridge();
    if (app && typeof app.closePosterModal === "function") {
      app.closePosterModal();
    }
    mode = "stage";
    currentGame = target;
    document.body.classList.add("pf-v3-ready");
    document.body.dataset.pfMode = "stage";
    delete document.body.dataset.pfOverlayOpen;
    if (hubEl) hubEl.hidden = true;
    if (backHubBtn) backHubBtn.hidden = false;
    if (quickSwitchBtn) quickSwitchBtn.hidden = false;
    if (quickSwitchLabel) quickSwitchLabel.textContent = GAME_MAP[target].title;
    if (stageDockEl) {
      renderStageDock();
      stageDockEl.hidden = false;
    }
    if (app && typeof app.switchTab === "function") {
      app.switchTab(target);
    }
    try {
      window.scrollTo({ top: 0, behavior: "auto" });
    } catch (_) {
      window.scrollTo(0, 0);
    }
  }

  function boot() {
    hubEl = document.getElementById("pfArcadeHub");
    stageDockEl = document.getElementById("pfStageDock");
    backHubBtn = document.getElementById("pfBackHubBtn");
    quickSwitchBtn = document.getElementById("pfQuickSwitchBtn");
    quickSwitchLabel = document.getElementById("pfQuickSwitchLabel");
    quickMenuEl = document.getElementById("pfQuickMenu");
    topSoundBtn = document.getElementById("pfTopSoundBtn");

    if (!hubEl) return;

    const dateParts = getLocalDateParts();
    dailyDateLabel = dateParts.short;
    dailyGameKey = pickDailyGameKey(dateParts.iso);

    renderHubMarkup();

    if (backHubBtn) {
      backHubBtn.addEventListener("click", enterHub);
    }

    if (quickSwitchBtn) {
      quickSwitchBtn.addEventListener("click", function (e) {
        e.stopPropagation();
        if (quickMenuOpen) {
          closeQuickMenu(false);
        } else {
          openQuickMenu();
        }
      });
    }

    if (topSoundBtn) {
      topSoundBtn.addEventListener("click", function () {
        const app = getAppBridge();
        if (app && typeof app.toggleSound === "function") {
          app.toggleSound();
        }
      });
    }

    const app = getAppBridge();
    if (app && typeof app.isMuted === "function") {
      syncTopSoundBtn(app.isMuted());
    }

    window.addEventListener("playforge:sound", function (e) {
      const muted = Boolean(e && e.detail && e.detail.muted);
      syncTopSoundBtn(muted);
    });

    window.addEventListener("playforge:storage", refreshAllProgressAndBadges);
    window.addEventListener("storage", refreshAllProgressAndBadges);

    document.addEventListener("click", function (e) {
      if (!quickMenuOpen) return;
      const target = e.target;
      if (quickMenuEl && quickMenuEl.contains(target)) return;
      if (quickSwitchBtn && quickSwitchBtn.contains(target)) return;
      closeQuickMenu(false);
    });

    window.addEventListener("blur", function () {
      closeQuickMenu(false);
    });

    window.addEventListener("keydown", function (e) {
      const ucModal = document.getElementById("pfUpdateCenterModal");
      const posterModal = document.getElementById("posterModal");
      const ucOpen = Boolean(ucModal && !ucModal.hidden);
      const posterOpen = Boolean(posterModal && !posterModal.hidden);

      if (quickMenuOpen) {
        if ((e.key === "Escape" || e.key === "Esc") && !ucOpen && !posterOpen) {
          e.preventDefault();
          e.stopImmediatePropagation();
          closeQuickMenu(true);
          return;
        }
        if (!ucOpen && !posterOpen && isGameControlKey(e)) {
          const insideMenu = Boolean(quickMenuEl && e.target && quickMenuEl.contains(e.target));
          const tag = (e.target && e.target.tagName) || "";
          const allowActivate = insideMenu && e.key === "Enter" && tag === "BUTTON";
          if (!allowActivate) {
            e.preventDefault();
            e.stopImmediatePropagation();
          }
          return;
        }
      }
    }, true);

    window.__PLAYFORGE_HUB__ = {
      enterHub: enterHub,
      enterStage: enterStage,
      refresh: refreshAllProgressAndBadges,
      getMode: function () { return mode; },
      getCurrentGame: function () { return currentGame; }
    };

    enterHub();
  }

  if (window.__PLAYFORGE_APP__) {
    boot();
  } else if (document.readyState === "complete") {
    boot();
  } else {
    document.addEventListener("DOMContentLoaded", boot);
  }
})();
