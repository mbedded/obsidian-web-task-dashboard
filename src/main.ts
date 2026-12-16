import { type App, debounce, type Debouncer, getLanguage, Notice, Plugin, type PluginManifest, requestUrl, WorkspaceLeaf } from "obsidian";
import { DEFAULT_SETTINGS, EndpointType, type ITracksPluginSettings } from "./settings/Settings";
import { MainViewModel, VIEW_TYPE_MAIN } from "./views/MainViewModel";
import { initializeLocalization } from "./main.localization";
import { TracksAdapter } from "./adapters/TracksAdapter";
import { SettingTab } from "./settings/SettingTab";
import { t } from "./localizer/Localizer";
import { SimpleMessenger } from "./messenger/SimpleMessenger";
import { CreateTaskModal } from "./modals/CreateTaskModal";
import type { ITaskAdapter } from "./adapters/ITaskAdapter";
import { Helpers } from "./utils/Helpers";
import { EditTaskModal } from "./modals/EditTaskModal";
import { Logger } from "./utils/Logger";
import { type IMessenger } from "./messenger/IMessenger";
import { DoNothingAdapter } from "./adapters/DoNothingAdapter";

/**
 * This is the main class of the TracksPlugin.
 * It manages the initial setup, configuration and reacts to events.
 */
export default class TracksPlugin extends Plugin {
  private static readonly DEFAULT_NOTICE_TIME: number = 3000;
  private static readonly ERROR_NOTICE_TIME: number = 15000;

  private readonly messenger: IMessenger;
  private readonly logger: Logger;
  private readonly notifySettingsChanged: Debouncer<[], void>;
  private adapter: ITaskAdapter | undefined | null;

  public declare settings: ITracksPluginSettings;

  constructor(app: App, manifest: PluginManifest) {
    super(app, manifest);

    this.logger = new Logger();
    this.messenger = new SimpleMessenger(this.logger);
    this.notifySettingsChanged = debounce(() => this.messenger.send("settings_changed", {settings: this.settings}), 500, true);

    this.logger.initialize(this.messenger);

    let appLanguage = getLanguage();
    initializeLocalization(appLanguage);
    this.registerEvents();
  }

  private registerEvents() {
    this.messenger.on("show_notice", message => {
        this.showNotice(message);
      }
    );

    this.messenger.on("show_notice_error", message => {
        message = `${t("notice.prefix-error")}: ${message}`;
        this.showNotice(message, TracksPlugin.ERROR_NOTICE_TIME);
      }
    );

    this.messenger.on("update_task", async (task) => {
        const clonedTask = Helpers.clone(task);
        const adapter = this.getAdapter();
        const contexts = await adapter.getActiveContextsFromCache();
        new EditTaskModal(this.app, adapter, this.messenger, clonedTask, contexts).open();
      }
    );

    this.messenger.on("settings_changed", args => {
      // We reset the view and the adapter.
      // The user must open the view again, to use the new endpoint.
      this.app.workspace.detachLeavesOfType(VIEW_TYPE_MAIN);
      this.adapter = null;
    });
  }

  async onload() {
    await this.loadSettingsAndInitialize();

    // This adds a settings tab so the user can configure various aspects of the plugin
    this.addSettingTab(new SettingTab(this.app, this));

    // Sidebar
    this.addRibbonIcon("square-check-big", t("commands.open-dashboard"), async () => {
      await this.activateView();
    });

    // Commands
    this.registerCommands();

    // Views
    this.registerView(
      VIEW_TYPE_MAIN,
      (leaf) => {
        const adapter = this.getAdapter();
        return new MainViewModel(leaf, adapter, this.messenger);
      }
    );
  }

  private registerCommands() {
    this.addCommand({
      id: "open-dashboard",
      name: t("commands.open-dashboard"),
      callback: async () => {
        await this.activateView();
      }
    });

    this.addCommand({
      id: "reload-tasks",
      name: t("commands.reload-tasks"),
      callback: () => {
        this.showNotice(t("notice.command-reload"))
        this.messenger.send("reload", undefined);
      }
    })

    this.addCommand({
      id: "create-task",
      name: t("commands.create-task"),
      callback: async () => {
        const adapter = this.getAdapter();
        const contexts = await adapter.getActiveContextsFromCache();
        new CreateTaskModal(this.app, adapter, this.messenger, contexts).open();
      }
    })
  }

  onunload() {
    this.messenger.dispose();
  }

  async loadSettingsAndInitialize() {
    this.settings = Object.assign({}, DEFAULT_SETTINGS, await this.loadData()) as ITracksPluginSettings;

    this.logger.setLoggers(this.settings.debugEnableConsoleLogging);
  }

  saveData(data: any): Promise<void> {
    // We changed the settings to use Obsidian's declarative API.
    // So we have to react on the general "save data" event to detect if settings of our plugin have changed.
    // With a debouncer we reduce the number of events sent to the components.
    this.notifySettingsChanged();
    return super.saveData(data);
  }

  private getAdapter(): ITaskAdapter {
    if (this.adapter == null) {
      let endpointType = this.settings.endpointType;
      switch (this.settings.endpointType) {
        case EndpointType.Tracks:
          let token = Helpers.createBasicToken(this.app, this.messenger, this.settings);
          this.adapter = new TracksAdapter(this.settings.endpointUrl, token, requestUrl, this.messenger, this.logger);
          break;

        default:
          this.messenger.send("show_notice_error", t("notice.error-unknown-endpoint-type"));
          this.logger.error(`Unknown endpoint type: ${endpointType}`);
          return new DoNothingAdapter();
      }
    }

    return this.adapter;
  }

  async activateView() {
    const {workspace} = this.app;

    let leaf: WorkspaceLeaf | null;
    const leaves = workspace.getLeavesOfType(VIEW_TYPE_MAIN);

    if (leaves.length > 0) {
      // A leaf (tab) with our views exists already. We use this.
      leaf = leaves[0];
    } else {
      // Our views could not be found in the workspace, create a new tab.
      leaf = workspace.getLeaf("tab");
      await leaf.setViewState({type: VIEW_TYPE_MAIN, active: true});
    }

    // "Reveal" the leaf in case it is in a collapsed sidebar
    await workspace.revealLeaf(leaf);
  }

  private showNotice(message: string, duration: number = TracksPlugin.DEFAULT_NOTICE_TIME): void {
    new Notice(message, duration);
  }
}
