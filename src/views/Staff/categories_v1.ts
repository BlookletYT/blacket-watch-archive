export interface StaffTool {
    icon: string;
    text: string;
    link: string;
}

export interface StaffCategory {
    icon: string;
    label: string;
    tools: StaffTool[];
}

export const STAFF_CATEGORIES: StaffCategory[] = [
    {
        icon: "fas fa-palette",
        label: "Design Tools",
        tools: [
            {
                icon: "fas fa-box-open",
                text: "3D Packs",
                link: "/staff/design-tools/packs"
            }
        ]
    }
];
