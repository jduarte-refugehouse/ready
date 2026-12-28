// Takes names and other identifying details out of a description before it leaves the
// device, and again on the server. It is a best effort, not a guarantee: a name typed in
// lower case that is not on the list, or one that is also an ordinary word, can get through.
// That is why the panel still asks the reader not to use a real name.

const NAMES =
  "aaliyah aaron abby abigail adam addison adrian aiden alex alexa alexander alexis alicia alyssa amanda amber amy andrea andrew angel angela anna anthony antonio ashley austin ava bella benjamin brandon brayden brianna brittany brooklyn caleb cameron carlos carter charlotte chloe christian christopher cody connor daniel david destiny diego dominic dylan elena eli elijah elizabeth ella emily emma eric ethan evan evelyn gabriel gabriela gavin hailey hannah harper henry isaac isabella isaiah jackson jacob jaden james jasmine jason javier jayden jeremiah jessica jesus john jonathan jordan jose joseph joshua josiah juan julian justin kaitlyn kayla kaylee kevin kimberly kyle landon lauren layla leah leo levi liam lily logan lucas luis luke madison makayla maria mason matthew maya megan mia michael miguel natalie nathan nevaeh nicholas noah nicole olivia owen paxton rachel rebecca ryan samantha samuel sam sarah savannah sebastian sofia sophia stephanie taylor thomas trinity tyler victoria william wyatt xavier zachary zoe zoey"
    .split(" ")

// Capitalized words that are not names and help find the right screen.
const KEEP = new Set(
  "I I'm I'll I've I'd CPS DFPS ER ICU EMS CPR RN TBRI IDD STASS TFFC OCOK Monday Tuesday Wednesday Thursday Friday Saturday Sunday January February March April May June July August September October November December Refuge House Case Specialist Treatment Manager Program Director Executive Poison Help Tylenol Benadryl Advil Motrin Narcan EpiPen Xbox Christmas Thanksgiving Easter Spanish English".split(" "),
)

// Ordinary words that can start a sentence or follow "called".
const COMMON = new Set(
  "he she it they we you i the a an this that these those my our his her their there someone nobody everyone everybody somebody one who what when where why how and but so then now today yesterday tonight mom dad mother father brother sister grandma grandpa aunt uncle child kid boy girl baby teen youth police 911 for me him them us".split(" "),
)

const MARK = "[name]"

export function scrub(input: string): string {
  let s = input
  // Email addresses, phone numbers, dates and street addresses.
  s = s.replace(/[\w.+-]+@[\w-]+\.[\w.]+/g, "[removed]")
  s = s.replace(/\(?\b\d{3}\)?[\s.-]?\d{3}[\s.-]?\d{4}\b/g, "[removed]")
  s = s.replace(/\b\d{1,2}[/-]\d{1,2}(?:[/-]\d{2,4})?\b/g, "[removed]")
  s = s.replace(/\b\d{2,6}\s+[A-Za-z0-9.' ]{2,30}\b(?:street|st|avenue|ave|road|rd|drive|dr|lane|ln|boulevard|blvd|court|ct|way)\b\.?/gi, "[removed]")
  // A word after "named", "called" or "name is".
  s = s.replace(/\b(named|called|name is|name's)\s+([A-Za-z'-]+)/gi, (m, cue: string, word: string) =>
    KEEP.has(word) || COMMON.has(word.toLowerCase()) ? m : `${cue} ${MARK}`,
  )
  // Common first names, however they are typed.
  s = s.replace(new RegExp(`\\b(${NAMES.join("|")})('s)?\\b`, "gi"), `${MARK}$2`)
  // Any other capitalized word that does not start a sentence.
  s = s.replace(/([^.!?\n]\s+)([A-Z][a-z'-]+)\b/g, (m, before: string, word: string) => (KEEP.has(word) ? m : `${before}${MARK}`))
  // A capitalized word that starts the text and is followed by a verb-like cue: "Xyla is", "Xyla was", "Xyla's".
  s = s.replace(/(^|[.!?\n]\s*)([A-Z][a-z'-]+)(?=('s)?\s+(is|was|has|had|will|won't|keeps|came|got|said|says|ran|hit|threw|took|wants|can't|cannot|doesn't|did|didn't)\b)/g, (m, start: string, word: string) =>
    KEEP.has(word) || COMMON.has(word.toLowerCase()) ? m : `${start}${MARK}`,
  )
  return s
}
