local _ = require("gettext")
local BD = require("ui/bidi")
local DataStorage = require("datastorage")
local InfoMessage = require("ui/widget/infomessage")
local logger = require("logger")
local LuaSettings = require("luasettings")
local MultiInputDialog = require("ui/widget/multiinputdialog")
local UIManager = require("ui/uimanager")
local Menu = require("ui/widget/menu")

local LegisSettings = {
  settings = nil,
  data = nil,
}
LegisSettings.__index = LegisSettings

local SETTING_KEY = "legis"
local DEFAULTS = {
  server_url = "",
  sync_on_suspend = true,
  aggressive_suspend_sync = false,
  suspend_connect_timeout_s = 10,
}

local function open_settings_handle()
  local path = DataStorage:getSettingsDir() .. "/" .. SETTING_KEY .. ".lua"
  return LuaSettings:open(path)
end

local function clamp(v, lo, hi)
  if v < lo then
    return lo
  end
  if v > hi then
    return hi
  end
  return v
end

function LegisSettings:new()
  local obj = setmetatable({}, self)
  obj.settings = open_settings_handle()
  local success, result = pcall(function()
    return obj.settings:readSetting(SETTING_KEY, {}) or {}
  end)
  if success then
    obj.data = result
  else
    logger.err("[Legis] Error reading settings, using defaults:", result)
    obj.data = {}
  end
  return obj
end

function LegisSettings:reload()
  local success, result = pcall(function()
    return self.settings:readSetting(SETTING_KEY, {}) or {}
  end)
  if success then
    self.data = result
  else
    logger.err("[Legis] Error reloading settings:", result)
  end
end

function LegisSettings:writeData()
  local success, error_msg = pcall(function()
    if not self.settings then
      logger.err("[Legis] No settings object available for write")
      return false
    end
    logger.dbg("[Legis] Saving settings data:", self.data)
    self.settings:saveSetting(SETTING_KEY, self.data)
    self.settings:flush()
    logger.dbg("[Legis] Settings saved and flushed successfully")
    return true
  end)

  if not success then
    logger.err("[Legis] Error writing settings:", error_msg)
    return false
  end
  return true
end

function LegisSettings:update(patch)
  for k, v in pairs(patch or {}) do
    logger.dbg("[Legis] Updating setting:", k, "=", v)
    self.data[k] = v
  end
  return self:writeData()
end

function LegisSettings:getServerURL()
  return self.data.server_url or DEFAULTS.server_url
end
function LegisSettings:setServerURL(url)
  url = tostring(url or ""):gsub("/*$", "")
  self:update({ server_url = url })
end

function LegisSettings:getSyncOnSuspendEnabled()
  local value = self.data.sync_on_suspend
  if value == nil then
    logger.dbg("[Legis] sync_on_suspend not set, using default:", DEFAULTS.sync_on_suspend)
    return DEFAULTS.sync_on_suspend
  end
  return value
end
function LegisSettings:setSyncOnSuspendEnabled(enabled)
  return self:update({ sync_on_suspend = (enabled == true) })
end
function LegisSettings:toggleSyncOnSuspend()
  local current = self:getSyncOnSuspendEnabled()
  local new_value = not current
  local success = self:setSyncOnSuspendEnabled(new_value)

  if success then
    local message = new_value and _("Sync on suspend enabled") or _("Sync on suspend disabled")
    UIManager:show(InfoMessage:new({ text = message, timeout = 2 }))
    logger.info("[Legis] Sync on suspend toggled from", current, "to", new_value)
  else
    UIManager:show(InfoMessage:new({ text = _("Error toggling sync setting"), timeout = 3 }))
    logger.err("[Legis] Failed to toggle sync_on_suspend")
  end

  return success
end

function LegisSettings:getAggressiveSuspendEnabled()
  local value = self.data.aggressive_suspend_sync
  if value == nil then
    logger.dbg(
      "[Legis] aggressive_suspend_sync not set, using default:",
      DEFAULTS.aggressive_suspend_sync
    )
    return DEFAULTS.aggressive_suspend_sync
  end
  return value
end
function LegisSettings:setAggressiveSuspendEnabled(enabled)
  return self:update({ aggressive_suspend_sync = (enabled == true) })
end
function LegisSettings:toggleAggressiveSuspend()
  local current = self:getAggressiveSuspendEnabled()
  local new_value = not current
  local success = self:setAggressiveSuspendEnabled(new_value)

  if success then
    local message = new_value and _("Aggressive suspend sync enabled")
      or _("Aggressive suspend sync disabled")
    UIManager:show(InfoMessage:new({ text = message, timeout = 2 }))
    logger.info("[Legis] Aggressive suspend sync toggled from", current, "to", new_value)
  else
    UIManager:show(
      InfoMessage:new({ text = _("Error toggling aggressive sync setting"), timeout = 3 })
    )
    logger.err("[Legis] Failed to toggle aggressive_suspend_sync")
  end

  return success
end

function LegisSettings:getSuspendConnectTimeout()
  local t = tonumber(self.data.suspend_connect_timeout_s)
  if not (t and t == t) then
    logger.dbg(
      "[Legis] suspend_connect_timeout_s not valid, using default:",
      DEFAULTS.suspend_connect_timeout_s
    )
    return DEFAULTS.suspend_connect_timeout_s
  end
  return clamp(t, 3, 60)
end
function LegisSettings:setSuspendConnectTimeout(sec)
  local t = tonumber(sec)
  if not (t and t == t) then
    logger.warn("[Legis] Invalid timeout value, using default:", sec)
    t = DEFAULTS.suspend_connect_timeout_s
  end
  t = clamp(t, 3, 60)
  return self:update({ suspend_connect_timeout_s = t })
end

function LegisSettings:editServerSettings()
  self.settings_dialog = MultiInputDialog:new({
    title = _("Legis settings"),
    fields = {
      {
        text = self.data.server_url,
        description = _("Server URL:"),
        hint = _("http://example.com:port"),
      },
    },
    buttons = {
      {
        {
          text = _("Cancel"),
          id = "close",
          callback = function()
            UIManager:close(self.settings_dialog)
          end,
        },
        {
          text = _("Info"),
          callback = function()
            UIManager:show(InfoMessage:new({
              text = _("Enter the location of your Legis server"),
            }))
          end,
        },
        {
          text = _("Apply"),
          callback = function()
            local myfields = self.settings_dialog:getFields()
            local server_url = myfields[1]

            if server_url == "" then
                UIManager:show(InfoMessage:new({
                    text = _("Please enter a server URL."),
                }))
                return
            end

            if not server_url:match("^https?://") then
                UIManager:show(InfoMessage:new({
                    text = _("The server URL must start with 'http://' or 'https://'.\n\n"),
                }))
                return
            end

            self:setServerURL(server_url)
            UIManager:close(self.settings_dialog)
            UIManager:show(InfoMessage:new({
                text = _("Legis settings saved."),
                timeout = 2,
            }))
          end,
        },
      },
    },
  })

  UIManager:show(self.settings_dialog)
  self.settings_dialog:onShowKeyboard()
end

function LegisSettings:editTimeoutDialog()
  local current = tostring(self:getSuspendConnectTimeout())
  self.timeout_dialog = MultiInputDialog:new({
    title = _("Suspend connect timeout (seconds)"),
    fields = {
      {
        text = current,
        description = _("Timeout (3..60):"),
        hint = _("10"),
        input_type = "number",
      },
    },
    buttons = {
      {
        {
          text = _("Cancel"),
          id = "close",
          callback = function()
            UIManager:close(self.timeout_dialog)
          end,
        },
        {
          text = _("Apply"),
          callback = function()
            local fields = self.timeout_dialog:getFields()
            self:setSuspendConnectTimeout(fields[1])
            UIManager:close(self.timeout_dialog)
            UIManager:show(InfoMessage:new({ text = _("Timeout saved."), timeout = 2 }))
          end,
        },
      },
    },
  })
  UIManager:show(self.timeout_dialog)
  self.timeout_dialog:onShowKeyboard()
end

return LegisSettings
