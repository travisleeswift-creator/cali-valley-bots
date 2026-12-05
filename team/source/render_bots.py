# Regenerates team/TEAM.md, team.json, line.json, cvs/*.md, avatars/*.svg. Then run: node scripts/gen-team.mjs
import json, re, os, sys, html
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from bots_s import S
from bots_p1 import P1
from bots_p2 import P2
from bots_p3 import P3
REPO=sys.argv[1] if len(sys.argv)>1 else os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..'))
HERE=os.path.dirname(os.path.abspath(__file__))
EM=json.load(open(HERE+'/roster.json'))
assert len(EM)==11, len(EM)
PEOPLE=P1+P2+P3
by={p['id']:p for p in PEOPLE}
ids=[l[0] for l in S['line']]
assert sorted(ids)==sorted(by) and sorted(ids)==sorted(EM)
for p in PEOPLE:
    p.update(EM[p['id']]); 
    for h in p['handoffs']: assert h[0] in by,(p['id'],h)
DIS="> **AI team persona, not a real person.** This CV describes an in-world background for an AI agent on the Cali Valley Bots team. The sections before \"Career record (original)\" extend the persona; the original career record is kept unchanged at the end. Employers, institutions, dates and achievements are part of the persona and are not claims about real individuals. The tools, techniques and standards named are real and current."
def initials(n):
    parts=[w for w in n.replace("Dr. ","").split() if w[0].isalpha() and not (len(w)==2 and w.endswith("."))]
    return (parts[0][0]+parts[-1][0]).upper()
def cv_md(p):
    o=[];A=o.append
    A(f"# {p['full']}");A(f"### {p['title']}")
    A(f"**{S['studio']}** · {p['pod']} pod · {p['location']} · {p['years']}");A("")
    A(f"![{p['name']}](../avatars/{p['id']}.svg)");A("");A(DIS);A("");A(f"> *\"{p['motto']}\"*");A("");A("---");A("")
    A("## Personal statement");A("")
    for x in p['statement']:A(x);A("")
    A("---");A("");A("## Background");A("")
    for x in p['background']:A(x);A("")
    A("---");A("");A("## Career highlights");A("")
    for x in p['highlights']:A(f"- {x}")
    A("");A("---");A("");A("## Professional experience");A("")
    A(f"### {p['title']} — {S['studio']}");A("*2026 – present · Remote*");A("")
    for b in p['now']:A(f"- {b}")
    A("")
    for r,org,yrs,bl in p['jobs']:
        A(f"### {r} — {org}");A(f"*{yrs}*");A("")
        for b in bl:A(f"- {b}")
        A("")
    A("---");A("");A(f"## {p['work_title']}");A("")
    A("| "+" | ".join(p['work_cols'])+" |");A("|"+"---|"*len(p['work_cols']))
    for r in p['work']:A("| "+" | ".join(r)+" |")
    A("");A("---");A("");A("## Education");A("")
    for a,b,c,bl in p['edu']:
        A(f"**{a}** — {b}");A(f"*{c}*");A("")
        for x in bl:A(f"- {x}")
        if bl:A("")
    if p['certs']:
        A("**Certifications**");A("")
        for c in p['certs']:A(f"- {c}")
        A("")
    A("---");A("");A("## Talks and publications");A("")
    for lab,k in (("Talks","talks"),("Publications","pubs")):
        if p[k]:
            A(f"**{lab}**");A("")
            for x in p[k]:A(f"- {x}")
            A("")
    A("---");A("");A("## Awards and honours");A("")
    for x in p['awards']:A(f"- {x}")
    A("");A("---");A("");A("## Skills");A("")
    for g,items in p['skills'].items():
        A(f"**{g}**");A("")
        for x in items:A(f"- {x}")
        A("")
    A("**Tools**");A("")
    for x in p['tools']:A(f"- {x}")
    A("");A("---");A("");A("## Languages");A("")
    for x in p['langs']:A(f"- {x}")
    A("");A("---");A("");A("## Community");A("")
    for x in p['community']:A(f"- {x}")
    A("");A("---");A("");A("## Interests");A("");A(p['interests']);A("")
    A("---");A("");A("## References");A("");A(p['refs']);A("")
    A("---");A("");A("## Job role and responsibilities at Cali Valley Bots");A("")
    A(f"**Owns.** {p['owns']}");A("")
    A("**Responsibilities**");A("")
    for x in p['resp']:A(f"- {x}")
    A("");A("**Quality standards**");A("")
    for x in p['qs']:A(f"- {x}")
    A("");A("**Definition of done**");A("")
    for x in p['dod']:A(f"- [ ] {x}")
    A("");A("**Escalation**");A("")
    for x in p['esc']:A(f"- {x}")
    A("");A("**Standing hand-offs**");A("")
    for w,d,t in p['handoffs']:A(f"- **{by[w]['name']}** ({d}) — {t}")
    A("");A("---");A("");A("## Career record (original)");A("")
    A("*Kept exactly as it was before the Art 1.5 upgrade.*");A("")
    A("```text");A(open(HERE+f"/original-cvs/{p['id']}.txt").read().strip());A("```");A("")
    return "\n".join(o)
def avatar(p):
    a=p['accent'];mono=initials(p['name']);t=html.escape(f"{p['name']} — {p['title']}")
    return f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128" width="128" height="128" role="img" aria-label="{html.escape(p['name'])} monogram avatar">
  <title>{t}</title>
  <defs>
    <radialGradient id="g" cx="30%" cy="22%" r="85%">
      <stop offset="0" stop-color="{a}" stop-opacity="0.34"/>
      <stop offset="0.55" stop-color="{a}" stop-opacity="0.07"/>
      <stop offset="1" stop-color="{a}" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect width="128" height="128" rx="30" fill="#171A26"/>
  <rect width="128" height="128" rx="30" fill="url(#g)"/>
  <rect x="3" y="3" width="122" height="122" rx="27" fill="none" stroke="{a}" stroke-opacity="0.55" stroke-width="2"/>
  <path d="M22 98 H106" stroke="{a}" stroke-opacity="0.35" stroke-width="2" stroke-linecap="round"/>
  <text x="64" y="76" text-anchor="middle" font-family="'Space Grotesk','Inter','Segoe UI',Arial,sans-serif" font-size="46" font-weight="700" letter-spacing="1" fill="{a}">{mono}</text>
  <circle cx="100" cy="28" r="6" fill="{a}"/>
  <circle cx="100" cy="28" r="10" fill="none" stroke="{a}" stroke-opacity="0.4" stroke-width="2"/>
  <text x="64" y="115" text-anchor="middle" font-family="'IBM Plex Mono','SFMono-Regular',Menlo,monospace" font-size="8.5" letter-spacing="2.2" fill="#ECE7DA" fill-opacity="0.55">CALI VALLEY BOTS</text>
</svg>
'''
def team_json():
    emps=[]
    for p in PEOPLE:
        emps.append({"id":p['id'],"slug":p['id'],"name":p['name'],"title":p['title'],"pod":p['pod'],"accent":p['accent'],"monogram":initials(p['name']),"motto":p['motto'],"owns":p['owns'],"dossier":p['dossier'],
          "specialities":list(p['skills'].values())[0][:8],"stack":p['tools'],"stackGroups":{"Tools":p['tools']},"responsibilities":p['resp'],"escalation":p['esc'],"qualityStandards":p['qs'],"definitionOfDone":p['dod'],
          "handoffs":[{"with":h[0],"studio":S['studio'],"direction":h[1],"what":h[2]} for h in p['handoffs']],"cv":f"cvs/{p['id']}.md","avatar":f"avatars/{p['id']}.svg"})
    return {"studio":S['studio'],"version":2,"note":"AI team personas, not real people. Each has a full CV in cvs/<id>.md in the Cali Valley Art 1.5 format, with the original career record kept at its end. Fields id, name, title, pod, accent, owns and dossier are the Team Console EMPLOYEES format.","pods":S['pods'],"employees":emps}
def team_md():
    o=[];A=o.append
    A("# Cali Valley Bots — Team Handbook");A("")
    A(DIS.replace("an AI agent on the Cali Valley Bots team","an AI agent on the Cali Valley Bots team").replace("This CV describes","These CVs describe"));A("")
    A("*Studio owner: Travis Lee Swift. Reference standard: Cali Valley Art 1.5.*");A("")
    A("## 1. Mission");A(S['handbook_mission']);A("")
    A("## 2. How the team works together")
    for x in ["**Two keys.** Marcus (architecture) and Elena (scope) co-sign the first locks; Levi holds the Crypto gate and Jonas holds the QA gate.","**Scope before structure, structure before screens.** Nothing is designed before the Scope Lock, nothing is built before the architecture is recorded.","**Contracts before clients.** Kai publishes API contracts so web and mobile build in parallel.","**Decisions are written down.** ADRs (Marcus), the decision log (Elena), the Design Lock (Amara), the threat model (Levi).","**Text and code only.** Nobody in the console can open files or images; each deliverable is a spec with exact numbers or code. Build it produces the real files.","**Accessibility and security are gate items,** not afterthoughts.","**Written hand-offs.** Each hand-off names the artefact, format and acceptance test. Unresolved conflicts, scope or spend questions go to Travis."]:A(f"- {x}")
    A("");A("## 3. The development line");A("")
    A("| # | Station | Owner | Takes in | Hands on | Gate |");A("|---|---|---|---|---|---|")
    for i,(id_,ph,stage,takes,out,gate) in enumerate(S['line'],1):
        A(f"| {i} | {stage} | [{by[id_]['name']}](cvs/{id_}.md) | {takes} | {out} | {gate or '—'} |")
    A("");A("### Phases");A("")
    for ph in S['phases']:A(f"- **{ph['name']}** — {ph['gate']}")
    A("");A("## 4. Roster");A("")
    A("| Pod | Name | Title | Owns |");A("|---|---|---|---|")
    for p in PEOPLE:A(f"| {p['pod']} | [{p['name']}](cvs/{p['id']}.md) | {p['title']} | {p['owns']} |")
    A("");A("## 5. Gates");A("")
    A("- **Crypto gate (Levi)** and **QA gate (Jonas)** are recorded on every sign-off in the Ledger.")
    A("- **G0 Scope Lock, G1 Architecture, G2 Design Lock, G4 Surfaces complete** are line gates: the owner confirms in the hand-off.")
    A("");A("## 6. Honest limits");A("")
    A("The team writes plans, specs and code. It does not run your servers, hold your keys or sign legal documents. Real files come from Build it, and anything touching money, personal data or law is reviewed by a qualified human before launch.")
    return "\n".join(o)+"\n"
for d in ("cvs","avatars"): os.makedirs(f"{REPO}/team/{d}",exist_ok=True)
w={}
for p in PEOPLE:
    md=cv_md(p);open(f"{REPO}/team/cvs/{p['id']}.md","w").write(md);w[p['id']]=len(md)
    open(f"{REPO}/team/avatars/{p['id']}.svg","w").write(avatar(p))
json.dump(team_json(),open(f"{REPO}/team/team.json","w"),indent=2,ensure_ascii=False)
open(f"{REPO}/team/TEAM.md","w").write(team_md())
# line data for gen-team
json.dump({"phases":S['phases'],"line":S['line']},open(f"{REPO}/team/line.json","w"),indent=2,ensure_ascii=False)
print(w)
