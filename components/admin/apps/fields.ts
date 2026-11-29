// Each app's own switches and values (Admin → an app → Settings, and the app's overview).
import type { SettingField } from "@/components/admin/AppTab";

export const EXCEL_FIELDS: SettingField[] = [
  {
    key: "requireAuthForDownload",
    kind: "switch",
    label: "Sign in to download",
    on: "People sign in (or make an account) before the installer downloads.",
    off: "Anyone can download the installer without an account.",
  },
  {
    key: "traverseEnabled",
    kind: "switch",
    label: "Traverse adjust in the app",
    on: "Traverse and level-run adjustment is shown in Excel to KML.",
    off: "Traverse adjustment is hidden in Excel to KML.",
  },
];

export const TL_FIELDS: SettingField[] = [
  {
    key: "tlEnabled",
    kind: "switch",
    label: "Traverse & Level open",
    on: "Signed-in people can use the app, save and share jobs.",
    off: "Closed: people see the message below instead of their jobs; nothing can be saved or shared. Kept jobs stay.",
  },
  { key: "tlMessage", kind: "text", label: "Message while closed", hint: "Leave empty for the standard text.", max: 300, placeholder: "Traverse & Level is closed for now." },
  {
    key: "tlSharing",
    kind: "switch",
    label: "Sharing jobs",
    on: "People can share a job with a colleague's email.",
    off: "The Share button is hidden; jobs already shared stay shared.",
  },
  {
    key: "tlKeepFiles",
    kind: "switch",
    label: "Keep copies of files",
    on: "CSVs opened and PDFs, CSVs and KMLs exported are kept in the account and in Admin → Files.",
    off: "Only the activity line is recorded; no copies are kept.",
  },
  { key: "tlMaxJobs", kind: "number", label: "Jobs per account", hint: "1 to 5000. Accounts over it keep their jobs but can't add new ones.", min: 1, max: 5000 },
];

export const SLOPE_FIELDS: SettingField[] = [
  {
    key: "slopeKeepJobs",
    kind: "switch",
    label: "Keep calculations in accounts",
    on: "Calculations made in the Windows program and the web app are kept in the account, on every device.",
    off: "Nothing new is kept in accounts; calculations stay on each device. Kept ones stay.",
  },
  { key: "slopeMaxJobs", kind: "number", label: "Calculations per account", hint: "1 to 5000. Accounts over it keep theirs but can't add new ones.", min: 1, max: 5000 },
];

export const TOOLKIT_FIELDS: SettingField[] = [
  {
    key: "toolkitPublic",
    kind: "switch",
    label: "Open to everyone",
    on: "Everyone with an account can download and use the Survey Toolkit.",
    off: "Only the testers in Survey Toolkit → Access can download and use it.",
  },
];
