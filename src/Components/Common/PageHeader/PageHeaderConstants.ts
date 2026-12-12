import { Code2, Globe, Radio } from "lucide-react";
import { PlaygroundMode } from "@/Components/Modules/Playground/store";
import { LucideIcon } from "lucide-react";

export interface headerTabsType {
    code: PlaygroundMode;
    label: string;
    Icon: LucideIcon;
}
export const headerTabs: headerTabsType[] = [
    { code: 'code', label: 'Code', Icon: Code2 },
    { code: 'web_pen', label: 'Web Pen', Icon: Code2 },
    { code: 'react', label: 'React', Icon: Radio },
    { code: 'angular', label: 'Angular', Icon: Radio },
    { code: 'vue', label: 'Vue', Icon: Radio },
    { code: 'api', label: 'API Client', Icon: Globe }
]