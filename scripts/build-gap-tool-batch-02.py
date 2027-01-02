#!/usr/bin/env python3
"""Build the second twenty tools from the practical coverage-gap backlog."""
from pathlib import Path
import importlib.util
import sys

ROOT = Path(__file__).resolve().parent.parent
SPEC = importlib.util.spec_from_file_location('gap_batch_01', ROOT / 'scripts/build-gap-tool-batch-01.py')
BASE = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(BASE)

# (slug, title, purpose, category, fields, caution, calculation)
TOOLS = [
('home-water-shutoff-map','Home Water Shutoff Map','Record how household members can identify and reach water shutoffs, with a review date.','Home & DIY',['Area / fixture','Shutoff location description','Tool needed and safe access notes','Who verified it and when','Professional contact or next step'],'Do not operate unfamiliar, damaged or unsafe equipment. Keep security-sensitive details private and follow local utility or professional guidance.',None),
('home-filter-change-record','Home Filter Change Record','Track filter model, replacement interval and the source of the manufacturer guidance.','Home & DIY',['Appliance or system (no account number)','Filter model / size','Manufacturer interval or instruction source','Last changed date','Next reminder date','Condition or fit notes'],'Use the exact manufacturer instructions for your model and application. This log does not determine water or air quality.',None),
('freezer-inventory-and-use-first','Freezer Inventory & Use-First List','Keep a simple dated list of frozen items and mark what should be used first.','Culinary & Food Science',['Item and quantity','Date frozen or packed','Storage location / drawer','Labelled use-by guidance','Use-first priority'],'A list cannot establish that food is safe. Follow food-safety guidance for cooling, freezing, thawing and storage time; discard food when safety is uncertain.',None),
('home-maintenance-seasonal-board','Home Maintenance Seasonal Board','Turn manufacturer and local seasonal tasks into a dated household checklist.','Home & DIY',['Task and area','Source / manufacturer instruction','Season or due date','Responsible person or role','Completion note / next review'],'This is an organizing aid, not a substitute for inspection or qualified work. Follow product instructions and use licensed professionals where required.',None),
('appliance-warranty-and-repair-ledger','Appliance Warranty & Repair Ledger','Keep purchase, warranty and repair facts together without storing payment credentials.','Productivity & Lifestyle',['Appliance / asset label','Purchase date','Warranty end date','Seller or manufacturer support route','Repair date and work performed','Receipt location (not payment details)'],'Warranty terms and consumer rights vary. Keep original documents securely and verify deadlines and coverage with the seller or official guidance.',None),
('household-bill-due-date-board','Household Bill Due-Date Board','Map recurring bill due dates and review windows without entering bank credentials.','Finance & Money',['Bill / service label','Amount or expected range','Due date','Payment method reminder (no account details)','Review or cancellation date'],'This is not financial advice. Never enter card numbers, bank logins or security codes; verify amounts and due dates with the provider.',None),
('subscription-renewal-audit','Subscription Renewal Audit','List recurring subscriptions, renewal dates and the next action to review each one.','Finance & Money',['Service name','Renewal date','Cost and billing period','Who uses it / purpose','Keep, review or cancel decision','Official cancellation route'],'This organizer is not financial advice and does not cancel services. Do not store login credentials or full payment details here. Check the provider’s current cancellation terms and retain confirmation securely.',None),
('returns-and-refunds-deadline-tracker','Returns & Refunds Deadline Tracker','Track purchase dates, return windows and evidence needed for a follow-up.','Productivity & Lifestyle',['Item / order nickname (no order number)','Purchase date','Return deadline from seller terms','Condition / packaging note','Contact date and response','Next action'],'Return rights and store policies vary by jurisdiction and purchase type. Verify deadlines from official seller terms and local consumer guidance.',None),
('moving-box-room-index','Moving Box Room Index','Create numbered box labels and a room-level index to make unpacking easier.','Home & DIY',['Box number / label','Destination room','Broad contents (avoid valuables)','Open-first priority','Fragile / handling note'],'Avoid recording valuable-item details or security information on public-facing labels. Keep the index somewhere private during a move.',None),
('household-shared-task-rotation','Household Shared Task Rotation','Draft a fair, reviewable rotation of recurring household tasks and coverage.','Wellbeing & Community',['Task and frequency','People who agreed to take part','Rotation order / dates','Accessibility or workload adjustment','Review date / unresolved question'],'Use this as a conversation aid, not a scorecard. Agree responsibilities together and avoid recording sensitive health or personal information.',None),
('home-energy-use-trend-log','Home Energy Use Trend Log','Compare dated meter readings to understand usage trends between readings.','Home & DIY',[('Previous meter reading','number'),('Current meter reading','number'),'Meter unit as displayed','Previous reading date','Current reading date','Tariff / billing period note'],'Readings can be affected by meter type, estimated bills and unit conventions. This does not predict a bill or replace supplier readings; never open sealed equipment.',None),
('work-shift-handover-brief','Work Shift Handover Brief','Prepare a concise handover of current work, blockers and next checks.','Productivity & Lifestyle',['Role / team area','Date and shift window','Completed work and verifiable status','Open task, owner and next step','Safety-critical escalation route','Information source / last checked'],'Use approved workplace systems for personal, confidential, regulated or safety-critical information. Follow your organization’s formal handover requirements.',None),
('meeting-decision-and-action-log','Meeting Decision & Action Log','Separate decisions, action owners and unresolved questions in a shareable meeting note.','Productivity & Lifestyle',['Meeting name and date','Decision and decision-maker / authority','Action, owner and due date','Open question','Next review date'],'Share notes only with intended participants and follow workplace confidentiality rules. Do not treat draft notes as formal approval unless confirmed.',None),
('event-access-needs-coordinator','Event Access Needs Coordinator','Turn attendee-approved access requests into discreet event logistics and confirmation checks.','Accessibility & Assistive Tools',['Event and date','Access arrangement to confirm (non-identifying)','Responsible organizer / role','Venue or supplier confirmation source','Check-in and fallback plan'],'Collect the minimum information necessary, with consent, through an appropriate private channel. Do not put attendee names or health details in public plans.',None),
('community-volunteer-shift-board','Community Volunteer Shift Board','Coordinate volunteer slots, role expectations and backup coverage.','Wellbeing & Community',['Shift date and time','Role / task and location','Volunteer who confirmed (use approved private records)','Briefing or equipment needed','Backup / cancellation route'],'Confirm consent and expectations directly. Store names and contact details in an approved private system, not a public board.',None),
('document-renewal-lead-time-planner','Document Renewal Lead-Time Planner','Work backwards from an expiry date using a chosen processing buffer and review date.','Productivity & Lifestyle',['Document type (no identifying number)','Expiry date','Chosen processing buffer in days','Official processing source','Reminder owner / date'],'Processing times and rules change. Verify with the issuing authority; the calculated reminder is not an eligibility or travel determination.',None),
('digital-file-cleanup-plan','Digital File Cleanup Plan','Plan a cautious, staged cleanup of duplicate or obsolete files with a backup check first.','Algorithms & Computer Science',['Device or folder area','File group / naming pattern','Backup verified and date','Review rule before deletion','Trial batch and result','Rollback or recovery route'],'Do not paste private file contents, passwords or personal records into this planner. Verify backups and inspect a small sample before deleting anything.',None),
('account-recovery-readiness-check','Account Recovery Readiness Check','Review whether recovery methods and trusted contact routes are current without recording secrets.','Algorithms & Computer Science',['Service category (not username)','Recovery email / phone current? (yes/no)','Backup codes stored securely? (yes/no)','Trusted recovery route checked date','Next safe action'],'Never enter passwords, one-time codes, recovery codes or full account identifiers. Make changes only on the service’s official site or app.',None),
('shared-equipment-loan-register','Shared Equipment Loan Register','Track borrowed community or household equipment, return expectations and condition notes.','Wellbeing & Community',['Equipment label / asset tag','Borrower role or initials (private list)','Loan date','Agreed return date','Condition at handoff / return','Follow-up needed'],'Get permission before recording identifying details. Keep contact information and valuable-asset locations in an approved private record.',None),
('small-project-materials-and-waste-estimator','Small Project Materials & Waste Estimator','Estimate material totals from dimensions, a waste allowance and package size.','Home & DIY',[('Measured project quantity','number'),('Waste allowance percent','number'),('Quantity per package','number'),'Unit (must match all quantities)','Measurement source / date'],'Estimates are approximate; verify measurements, product coverage and safety requirements. A waste allowance is not a structural design or building-code check.',None),
]


def main():
    check = '--check' in sys.argv
    bad = []
    for tool in TOOLS:
        path = ROOT / 'cards' / (tool[0] + '.html')
        content = BASE.render(tool)
        if check:
            if not path.exists() or path.read_text() != content:
                bad.append(path.name)
        else:
            path.write_text(content)
    if bad:
        print('Gap batch 02 drift: ' + ', '.join(bad), file=sys.stderr)
        return 1
    print(('Gap batch 02 OK' if check else 'Gap batch 02 generated') + ' — 20 tools')
    return 0

if __name__ == '__main__':
    raise SystemExit(main())
