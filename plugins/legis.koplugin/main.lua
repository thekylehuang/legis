local _ = require("gettext")
local Dispatcher = require("dispatcher")
local InfoMessage = require("ui/widget/infomessage")
local logger = require("logger")
local LegisUpload = require("upload")
local UIManager = require("ui/uimanager")
local WidgetContainer = require("ui/widget/container/widgetcontainer")
local LegisSettings = require("settings")
local LegisDbReader = require("db_reader")
local JSON = require("json")

local legis = WidgetContainer:extend({
  name = "legis",
  is_doc_only = false,
})

function legis:init()
  self:onDispatcherRegisterActions()
  self.ui.menu:registerToMainMenu(self)
  self.legis_settings = LegisSettings:new({})
  self:initMenuOrder()
end

function legis:addToMainMenu(menu_items)
  menu_items.legis = {
    text = _("Legis"),
    sorting_hint = "tools",
    sub_item_table = {
      {
        text = _("Synchronize data"),
        callback = function()
          self:performFullSync()
        end,
        separator = true,
      },

      {
        text = _("Sync on suspend"),
        checked_func = function()
          return self.legis_settings:getSyncOnSuspendEnabled()
        end,
        callback = function()
          self.legis_settings:toggleSyncOnSuspend()
        end,
      },

      {
        text = _("Aggressive sync on suspend (auto Wi-Fi)"),
        checked_func = function()
          return self.legis_settings:getAggressiveSuspendEnabled()
        end,
        enabled_func = function()
          return self.legis_settings:getSyncOnSuspendEnabled()
        end,
        callback = function()
          self.legis_settings:toggleAggressiveSuspend()
        end,
      },

      {
        text = _("Set suspend connect timeout…"),
        keep_menu_open = true,
        enabled_func = function()
          return self.legis_settings:getSyncOnSuspendEnabled()
        end,
        callback = function()
          self.legis_settings:editTimeoutDialog()
        end,
      },

      {
        text = _("Set server URL"),
        keep_menu_open = true,
        callback = function()
          self.legis_settings:editServerSettings()
        end,
      },
    },
  }
end

function legis:onDispatcherRegisterActions()
  Dispatcher:registerAction("legis_sync", {
    category = "none",
    event = "LegisSync",
    title = _("Legis: Sync all books"),
    general = true,
  })
end

function legis:onLegisSync()
  self:performFullSync()
end

function legis:performFullSync()
  local url = self.legis_settings:getServerURL()
  if not url or url == "" then
    UIManager:show(
      InfoMessage:new({ text = _("Legis server URL is not configured."), timeout = 3 })
    )
    return
  end

  local progress_info = InfoMessage:new({
    text = _("Starting sync..\nScanning reading history for books with annotations."),
  })
  UIManager:show(progress_info)

  local NetworkMgr = require("ui/network/manager")
  NetworkMgr:runWhenOnline(function()
    local ok, err = pcall(function()
      LegisUpload.syncAllBooks(url, function(progress)
        if progress.phase == "syncing" then
          UIManager:close(progress_info)
          progress_info = InfoMessage:new({
            text = string.format(
              _("Syncing: %d/%d books\n%d annotations for current book"),
              progress.current,
              progress.total,
              progress.annotation_count
            ),
          })
          UIManager:show(progress_info)
        elseif progress.phase == "complete" then
          UIManager:close(progress_info)
          if progress.total == 0 then
            UIManager:show(InfoMessage:new({
              text = _("No books with annotations found in reading history."),
              timeout = 3,
            }))
          else
            UIManager:show(InfoMessage:new({
              text = string.format(
                _("Sync complete!\n%d/%d books synced successfully\n%d failed"),
                progress.success,
                progress.total,
                progress.failed
              ),
              timeout = 5,
            }))
          end
        end
      end)
    end)

    if not ok then
      UIManager:close(progress_info)
      logger.err("[Legis] Full sync failed: " .. tostring(err))
      UIManager:show(InfoMessage:new({ text = _("Sync failed: " .. tostring(err)), timeout = 5 }))
    end
  end)
end

function legis:onSuspend()
  if not self.legis_settings:getSyncOnSuspendEnabled() then
    logger.dbg("[Legis] Sync on suspend is disabled, skipping")
    return
  end

  logger.info("[Legis] Device suspending - syncing data")

  if self.legis_settings:getAggressiveSuspendEnabled() then
    self:performAggressiveSyncOnSuspend()
  else
    self:performSyncOnSuspend()
  end
end

function legis:onPowerOff()
  if not self.legis_settings:getSyncOnSuspendEnabled() then
    return
  end

  logger.info("[Legis] Device powering off - syncing data")

  if self.legis_settings:getAggressiveSuspendEnabled() then
    self:performAggressiveSyncOnSuspend()
  else
    self:performSyncOnSuspend()
  end
end

function legis:onReboot()
  if not self.legis_settings:getSyncOnSuspendEnabled() then
    return
  end

  logger.info("[Legis] Device rebooting - syncing data")

  if self.legis_settings:getAggressiveSuspendEnabled() then
    self:performAggressiveSyncOnSuspend()
  else
    self:performSyncOnSuspend()
  end
end

function legis:performSyncOnSuspend()
  local server_url = self.legis_settings:getServerURL()
  if not server_url or server_url == "" then
    logger.info("[Legis] No server URL configured, skipping sync on suspend")
    return
  end

  if not self:isWiFiConnected() then
    logger.info("[Legis] WiFi not connected, skipping sync on suspend")
    return
  end

  local success, error_msg = pcall(function()
    LegisUpload.syncCurrentBook(server_url, true)
  end)

  if not success then
    message = "Error during auto sync: " .. tostring(error_msg)
    logger.err("[Legis] " .. message)
    UIManager:show(InfoMessage:new({
      text = _(message),
    }))
  else
    logger.info("[Legis] Suspend sync completed successfully")
  end
end

function legis:performAggressiveSyncOnSuspend()
  local server_url = self.legis_settings:getServerURL()
  if not server_url or server_url == "" then
    logger.info("[Legis] No server URL configured, skipping aggressive sync on suspend")
    return
  end

  local success, error_msg = pcall(function()
    local NetworkMgr = require("ui/network/manager")
    local was_wifi_on = NetworkMgr:isWifiOn()

    logger.info(
      "[Legis] Starting aggressive sync (WiFi was " .. (was_wifi_on and "on" or "off") .. ")"
    )

    if not was_wifi_on then
      logger.info("[Legis] Turning on WiFi for sync")
      NetworkMgr:turnOnWifi()

      local timeout = self.legis_settings:getSuspendConnectTimeout()
      local start_time = os.time()
      local connected = false

      while os.time() - start_time < timeout do
        if NetworkMgr:isConnected() then
          connected = true
          logger.info("[Legis] WiFi connected after " .. (os.time() - start_time) .. " seconds")
          break
        end
        os.execute("sleep 0.5")
      end

      if not connected then
        logger.warn("[Legis] WiFi connection timeout after " .. timeout .. " seconds")
      end
    end

    logger.info("[Legis] Performing sync")
    LegisUpload.syncCurrentBook(server_url, true)

    if not was_wifi_on then
      logger.info("[Legis] Turning off WiFi after sync")
      NetworkMgr:turnOffWifi()
    end

    logger.info("[Legis] Aggressive sync completed successfully")
  end)

  if not success then
    local message = "Error during aggressive auto sync: " .. tostring(error_msg)
    logger.err("[Legis] " .. message)

    pcall(function()
      local NetworkMgr = require("ui/network/manager")
      if NetworkMgr:isWifiOn() then
        logger.info("[Legis] Cleaning up: turning off WiFi after error")
        NetworkMgr:turnOffWifi()
      end
    end)
  end
end

function legis:isWiFiConnected()
  local success, result = pcall(function()
    local NetworkMgr = require("ui/network/manager")

    return NetworkMgr:isWifiOn() and NetworkMgr:isConnected()
  end)

  if not success then
    logger.err("[Legis] Error checking WiFi status:", result)
    return true
  end

  logger.dbg("[Legis] WiFi status - On:", result and "true" or "false")
  return result
end
function legis:initMenuOrder()
  local menu_order_modules = {
    "ui/elements/filemanager_menu_order",
    "ui/elements/reader_menu_order",
  }

  for _, module_name in ipairs(menu_order_modules) do
    local success, menu_order = pcall(require, module_name)
    if success and menu_order and menu_order.tools then
      local pos = 1
      for i, val in ipairs(menu_order.tools) do
        if val == "statistics" then
          pos = i + 1
          break
        end
      end
      table.insert(menu_order.tools, pos, "legis")
      logger.info("[Legis] Added to menu order using module: " .. module_name)
    end
  end
end

return legis
