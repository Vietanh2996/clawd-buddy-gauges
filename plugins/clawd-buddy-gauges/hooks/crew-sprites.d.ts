export declare const W: number
export declare const H: number
export declare const GROUND: number
export declare const TILE: string
export declare const FLOOR: string
export declare const PALETTE: readonly (string | null)[]
export declare const ANIMATIONS: readonly string[]
export declare const framesOf: (name: string) => { ms: number; frames: Uint8Array[] }
/** The frames with what the look draws past the usual 24 x 18, each `w` x `h`: `left`, `right` and `top` pixels larger. */
export declare const roomyFramesOf: (name: string) => { ms: number; frames: Uint8Array[]; left: number; right: number; top: number; w: number; h: number }
/** Each mood's animations, its own first: [animation, the name the settings show]. */
export declare const VARIANTS: Readonly<Record<string, readonly (readonly [string, string])[]>>
export declare const HERO_VARIANTS: Readonly<Record<'avengers' | 'justice-league', Readonly<Partial<Record<string, string>>>>>
