import { GlobalSearch } from "./GlobalSearch";
import { CreateMenu } from "./CreateMenu";
import { NotificationsMenu } from "./NotificationsMenu";
import { HelpMenu } from "./HelpMenu";
import { SettingsMenu } from "./SettingsMenu";
import { UserProfileMenu } from "./UserProfileMenu";

export function TopBar() {
  return (
    <div className="h-12 bg-card border-b border-border flex items-center px-3 shrink-0 relative z-10">
      <div className="flex-1 flex justify-center px-4">
        <GlobalSearch />
      </div>

      <div className="flex items-center gap-0.5">
        <CreateMenu />
        <NotificationsMenu />
        <HelpMenu />
        <SettingsMenu />
        <UserProfileMenu />
      </div>
    </div>
  );
}
