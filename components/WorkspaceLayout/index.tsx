"use client";

import LanguageSwitch from "@/components/LanguageSwitch";
import { cn } from "@/lib/utils";
import { SidebarProvider, SidebarTrigger } from "lynote-ui/sidebar";
import { useSyncExternalStore, type FC, type ReactNode } from "react";
import WorkspaceSidebar from "./WorkspaceSidebar";

const subscribeToClientReady = () => () => undefined;
const getClientReadySnapshot = () => true;
const getServerReadySnapshot = () => false;

export type WorkspaceLayoutProps = {
  children: ReactNode;
  /** 默认居中且最大宽度为 1400px，流式模式填满侧栏以外的可用空间。 */
  widthMode?: "fixed" | "fluid";
  sidebar?: ReactNode;
  header?: {
    title?: string;
    description?: string;
    icon?: ReactNode;
  };
  footer?: ReactNode;
  className?: string;
  mainClassName?: string;
  contentClassName?: string;
  headerClassName?: string;
  footerClassName?: string;
};

const WorkspaceLayout: FC<WorkspaceLayoutProps> = ({
  children,
  widthMode = "fixed",
  sidebar,
  header,
  footer,
  className,
  mainClassName,
  contentClassName,
  headerClassName,
  footerClassName,
}) => {
  const clientReady = useSyncExternalStore(
    subscribeToClientReady,
    getClientReadySnapshot,
    getServerReadySnapshot,
  );

  return (
    <SidebarProvider className={cn("", className)}>
      {sidebar && <WorkspaceSidebar>{sidebar}</WorkspaceSidebar>}

      <main
        data-client-ready={clientReady ? "true" : "false"}
        className={cn(
          "flex min-w-0 flex-1 flex-col overflow-y-auto",
          widthMode === "fixed" && "mx-auto max-w-[1400px]",
          mainClassName,
        )}
      >
        <header
          className={cn(
            "flex items-center gap-3 px-4 py-4 md:px-6",
            headerClassName,
          )}
        >
          {sidebar && <SidebarTrigger variant="outline" />}

          {header && (
            <div className="min-w-0">
              <h1 className="text-lg font-semibold md:text-2xl">
                {header.title}
              </h1>
              <p className="text-sm text-muted-foreground">
                {header.description}
              </p>
            </div>
          )}
          <div className="ml-auto">
            <LanguageSwitch />
          </div>
        </header>

        <div
          className={cn(
            "flex h-full min-h-0 flex-1 flex-col gap-4 p-4 md:p-6",
            contentClassName,
          )}
        >
          {children}
        </div>

        {footer && (
          <footer className={cn("px-4 py-4 md:px-6", footerClassName)}>
            {footer}
          </footer>
        )}
      </main>
    </SidebarProvider>
  );
};

export default WorkspaceLayout;
