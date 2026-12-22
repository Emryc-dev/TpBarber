import { useEffect, useState } from 'react';
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from '@/src/admin/components/ui/collapsible';
import {
  SidebarGroup,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
} from '@/src/admin/components/ui/sidebar';
import type {
  SidebarNavGroup,
  SidebarNavItem,
} from '@/src/admin/components/app-shared';
import { ChevronRightIcon } from 'lucide-react';

function NavCollapsibleRow({
  item,
  pathname,
  onNavigate,
}: {
  item: SidebarNavItem;
  pathname?: string;
  onNavigate: (path: string) => void;
}) {
  const isGroupActive =
    item.path === pathname ||
    Boolean(item.subItems?.some((subItem) => subItem.path === pathname));

  const [open, setOpen] = useState(isGroupActive);

  useEffect(() => {
    if (isGroupActive) {
      setOpen(true);
    }
  }, [isGroupActive]);

  if (!item.subItems?.length) {
    return (
      <SidebarMenuItem>
        <SidebarMenuButton
          isActive={item.path === pathname}
          render={
            <button
              type="button"
              onClick={() => item.path && onNavigate(item.path)}
            />
          }
        >
          {item.icon}
          <span>{item.title}</span>
        </SidebarMenuButton>
      </SidebarMenuItem>
    );
  }

  return (
    <Collapsible
      className="group/collapsible"
      open={open}
      onOpenChange={setOpen}
      render={<SidebarMenuItem />}
    >
      <CollapsibleTrigger render={<SidebarMenuButton isActive={isGroupActive} />}>
        {item.icon}
        <span>{item.title}</span>
        <ChevronRightIcon className="ml-auto transition-transform duration-200 group-data-[open]/collapsible:rotate-90" />
      </CollapsibleTrigger>
      <CollapsibleContent>
        <SidebarMenuSub>
          {item.subItems.map((subItem) => (
            <SidebarMenuSubItem key={subItem.title}>
              <SidebarMenuSubButton
                isActive={subItem.path === pathname}
                render={
                  <button
                    type="button"
                    onClick={() => subItem.path && onNavigate(subItem.path)}
                  />
                }
              >
                {subItem.icon}
                <span>{subItem.title}</span>
              </SidebarMenuSubButton>
            </SidebarMenuSubItem>
          ))}
        </SidebarMenuSub>
      </CollapsibleContent>
    </Collapsible>
  );
}

export function NavGroup({
  label,
  items,
  pathname,
  onNavigate,
}: SidebarNavGroup & {
  pathname?: string;
  onNavigate: (path: string) => void;
}) {
  return (
    <SidebarGroup>
      {label && <SidebarGroupLabel>{label}</SidebarGroupLabel>}
      <SidebarMenu>
        {items.map((item) => (
          <NavCollapsibleRow
            key={item.title}
            item={item}
            pathname={pathname}
            onNavigate={onNavigate}
          />
        ))}
      </SidebarMenu>
    </SidebarGroup>
  );
}
