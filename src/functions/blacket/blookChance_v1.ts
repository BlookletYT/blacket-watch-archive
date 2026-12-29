// baseShinyChance is the public config option, in percent (1 = 1% of drops are shiny)
export function getBlookChance(chance: number, shiny: boolean, baseShinyChance: number): number {
    return shiny ? chance * (baseShinyChance / 100) : chance;
}
