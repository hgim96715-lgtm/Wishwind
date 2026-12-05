import type { HelpContact, HelpCountry, HelpSituation } from "./contacts";
import type { Locale } from "@/i18n/config";

type En = { name?: string; what: string; hours?: string; channels?: string[] };

/** 도움 번호의 영어 표기. 번호·출처는 contacts.ts 그대로 쓰고 설명만 바꿈 */
const EN: Record<string, En> = {
  "kr-112": { name: "Police", what: "Report crimes and emergencies. Child abuse, elder abuse, domestic violence and missing persons can all be reported to 112.", hours: "24 hours", channels: ["Text 112 with your name, location and what is happening.", "If you can't speak, call 112 and press any number key."] },
  "kr-182": { name: "Missing Child Center, Korean National Police", what: "Report missing children and missing people with intellectual, autistic or mental disabilities or dementia. For a missing adult, call 112.", channels: ["Online: safe182.go.kr (Korean)"] },
  "kr-109": { name: "Suicide Prevention Hotline", what: "Talk to someone when you're thinking about dying or feel overwhelmed. You can also call if you're worried about someone.", hours: "24 hours" },
  "kr-1366": { name: "Women's Emergency Hotline", what: "Emergency counseling for domestic violence, sexual violence and stalking, with links to shelters, medical and legal help.", hours: "24 hours, every day" },
  "kr-1388": { name: "Youth Counseling", what: "Counseling for ages 9 to 24. Home, school, friends — anything.", hours: "24 hours", channels: ["Text #1388", "KakaoTalk #1388"] },
  "kr-117": { name: "School Violence Report Center", what: "Report school violence you experienced or witnessed, and get counseling.", channels: ["Text #0117"] },
  "kr-1577-1389": { name: "Elder Abuse Hotline", what: "Counseling when elder abuse is suspected. For urgent reports, call 112.", hours: "24 hours" },
  "kr-1644-8295": { name: "Disability Rights Advocacy Agency", what: "Report or get advice when abuse of a person with disabilities is suspected." },
  "kr-d4u": { name: "Digital Sex Crime Victim Support Center", what: "Help with hidden cameras, non-consensual sharing and threats, including removal of the content.", channels: ["Online: d4u.stop.or.kr (Korean)"] },
  "kr-132": { name: "Korea Legal Aid Corporation", what: "Legal advice for victims of crime and domestic violence, including what steps you can take." },
  "us-911": { what: "Emergencies: police, fire and ambulance." },
  "us-988": { what: "Suicide and mental health crisis support.", hours: "24 hours", channels: ["Text 988", "988lifeline.org"] },
  "us-ncmec": { name: "NCMEC (National Center for Missing & Exploited Children)", what: "Report a missing child or share a tip in the US." },
  "us-fbi-tips": { name: "FBI Tips (1-800-CALL-FBI)", what: "Share information about missing persons and cases the FBI is seeking. The US missing person cards on this site come from FBI public records. In an emergency, call 911.", channels: ["Online tips: tips.fbi.gov"] },
  "us-childhelp": { what: "Child abuse counseling and reporting guidance.", hours: "24 hours" },
  "us-ndvh": { what: "Support for domestic violence.", channels: ["Text START to 88788"] },
  "us-rainn": { name: "RAINN (sexual assault hotline)", what: "Support after sexual violence.", hours: "24 hours", channels: ["Online chat: hotline.rainn.org/online"] },
  "gb-999": { what: "Emergencies. For non-urgent police matters, call 101." },
  "gb-101": { what: "Non-emergency police reports and advice." },
  "gb-missing-people": { what: "Support for families of missing people, and a confidential line for people who have left home.", hours: "Phone 10am–5pm, text 10am–10pm" },
  "gb-samaritans": { what: "Someone to listen when things feel hard." },
  "gb-nspcc": { what: "Advice for adults worried about a child." },
  "gb-childline": { what: "A free line children can call themselves." },
  "jp-189": { name: "Child Guidance Center abuse line (189)", what: "Report or discuss child abuse; connects to the nearest child guidance center. Some IP phones can't reach it.", hours: "24 hours" },
  "jp-sos": { name: "24-hour Children's SOS Dial", what: "Counseling for children's worries and bullying.", hours: "24 hours" },
};

export function localizeContact(c: HelpContact, locale: Locale): HelpContact {
  if (locale !== "en") return c;
  const en = EN[c.id];
  return en ? { ...c, name: en.name ?? c.name, what: en.what, hours: en.hours, channels: en.channels } : c;
}

export const SITUATIONS_EN: Record<HelpSituation, { title: string; lead: string }> = {
  danger: { title: "I'm in danger now", lead: "Don't hesitate. Report it right away." },
  missing: { title: "Someone is missing", lead: "The longer you wait, the harder it gets. Report it now." },
  "child-abuse": { title: "I saw or am experiencing abuse", lead: "You don't need to be sure. If you suspect it, tell someone." },
  violence: { title: "Violence, sexual violence, stalking", lead: "You don't have to handle it alone. You can start with counseling." },
  mind: { title: "I'm struggling", lead: "Saying it out loud can make it a little lighter." },
  school: { title: "School violence", lead: "Both victims and witnesses can call." },
  "elder-disability": { title: "Abuse of older or disabled people", lead: "They may not be able to speak up, so people around them matter." },
  "digital-sex-crime": { title: "Digital sex crimes", lead: "Help is available, from removing content to counseling." },
  "victim-support": { title: "Support after a crime", lead: "Legal and practical support is available after the fact." },
};

export const COUNTRY_NAME_EN: Record<HelpCountry, string> = { KR: "South Korea", US: "United States", GB: "United Kingdom", JP: "Japan" };
