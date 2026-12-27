local _ = require("gettext")
local callApi = require("call_api")
local InfoMessage = require("ui/widget/infomessage")
local JSON = require("json")
local LegisDbReader = require("db_reader")
local LegisAnnotationReader = require("annotation_reader")
local logger = require("logger")
local UIManager = require("ui/uimanager")
local const = require("./const")
local Device = require("device")

local API_UPLOAD_LOCATION = "/api/plugin/import"
local API_DEVICE_LOCATION = "/api/plugin/device"

local LegisUpload = {}

function get_headers(body)
  local headers = {
    ["Content-Type"] = "application/json",
    ["Content-Length"] = tostring(#body),
  }
  return headers
end

function render_response_message(response, prefix, default_text)
  local text = prefix .. " " .. default_text
  if response ~= nil and response["message"] ~= nil then
    logger.dbg("[Legis] API message received: ", JSON.encode(response))
    text = prefix .. " " .. response["message"]
  end

  UIManager:show(InfoMessage:new({
    text = _(text),
  }))
end

function send_device_data(server_url, silent)
  local url = server_url .. API_DEVICE_LOCATION
  local body = {
    id = G_reader_settings:readSetting("device_id"),
    model = Device.model,
    version = const.VERSION,
  }
  body = JSON.encode(body)

  local ok, response = callApi("POST", url, get_headers(body), body)

  if ok ~= true and not silent then
    render_response_message(response, "Error:", "Unable to register device.")
  end
end

function send_statistics_data(server_url, silent, include_history)
  local url = server_url .. API_UPLOAD_LOCATION

  local annotations = LegisAnnotationReader.getAnnotationsByBook()

  local annotation_count = 0
  for _, book_annotations in pairs(annotations) do
    annotation_count = annotation_count + #book_annotations
  end

  if annotation_count > 0 then
    logger.info("[Legis] Syncing", annotation_count, "annotations")
  end

  local body = {
    stats = LegisDbReader.progressData(),
    books = LegisDbReader.bookData(),
    annotations = annotations,
    finished = LegisAnnotationReader.getFinishedByBook(include_history),
    version = const.VERSION,
  }

  body = JSON.encode(body)

  local ok, response = callApi("POST", url, get_headers(body), body)

  if not silent then
    if ok then
      render_response_message(response, "Success:", "Data uploaded.")
    else
      render_response_message(response, "Error:", "Data upload failed.")
    end
  end
end

function send_book_annotations(server_url, book_md5, annotations, total_pages, book_metadata)
  local url = server_url .. API_UPLOAD_LOCATION
  local device_id = G_reader_settings:readSetting("device_id")

  local cleaned_annotations = LegisAnnotationReader.cleanAnnotations(annotations, total_pages)

  local book_to_send = book_metadata

  if not book_to_send then
    local all_books = LegisDbReader.bookData()
    for _, book in ipairs(all_books) do
      if book.md5 == book_md5 then
        book_to_send = book
        break
      end
    end
  end

  if not book_to_send then
    logger.err(
      "[Legis] Cannot sync annotations for book " .. book_md5 .. ": no book metadata available"
    )
    return false, { error = "No book metadata available" }
  end

  local annotations_by_book = {}
  annotations_by_book[book_md5] = cleaned_annotations

  local body = {
    stats = {},
    books = { book_to_send },
    annotations = annotations_by_book,
    device_id = device_id,
    version = const.VERSION,
  }

  body = JSON.encode(body)
  return callApi("POST", url, get_headers(body), body)
end

function bulk_sync_all_books(server_url, progress_callback)
  logger.info("[Legis] Starting bulk sync of all books")

  local books_with_annotations = LegisAnnotationReader.getAllBooksWithAnnotations()

  if #books_with_annotations == 0 then
    logger.info("[Legis] No books with annotations found")
    if progress_callback then
      progress_callback({
        phase = "complete",
        total = 0,
        success = 0,
        failed = 0,
        message = "No books with annotations found",
      })
    end
    return
  end

  logger.info("[Legis] Found", #books_with_annotations, "books to sync")

  local total_books = #books_with_annotations
  local success_count = 0
  local failed_count = 0

  for i, book_info in ipairs(books_with_annotations) do
    logger.info(
      string.format(
        "[Legis] Syncing book %d/%d (MD5: %s, %d annotations)",
        i,
        total_books,
        book_info.md5,
        book_info.annotation_count
      )
    )

    if progress_callback then
      progress_callback({
        phase = "syncing",
        current = i,
        total = total_books,
        book_md5 = book_info.md5,
        annotation_count = book_info.annotation_count,
      })
    end

    local ok, response = send_book_annotations(
      server_url,
      book_info.md5,
      book_info.annotations,
      book_info.total_pages,
      book_info.book_metadata
    )

    if ok then
      success_count = success_count + 1
      logger.info("[Legis] Successfully synced book:", book_info.md5)
    else
      failed_count = failed_count + 1
      logger.err("[Legis] Failed to sync book:", book_info.md5)
    end

    if i < total_books then
      UIManager:nextTick(function() end)
    end
  end

  logger.info(
    string.format(
      "[Legis] Bulk sync complete: %d/%d books synced successfully, %d failed",
      success_count,
      total_books,
      failed_count
    )
  )

  if progress_callback then
    progress_callback({
      phase = "complete",
      total = total_books,
      success = success_count,
      failed = failed_count,
    })
  end
end

function LegisUpload.syncCurrentBook(server_url, silent)
  if silent == nil then
    silent = false
  end
  if server_url == nil or server_url == "" then
    UIManager:show(InfoMessage:new({
      text = _("Please configure the server URL first."),
    }))
    return
  end

  send_device_data(server_url, silent)
  send_statistics_data(server_url, silent)
end

function LegisUpload.syncAllBooks(server_url, progress_callback)
  if server_url == nil or server_url == "" then
    UIManager:show(InfoMessage:new({
      text = _("Please configure the server URL first."),
    }))
    return
  end

  send_device_data(server_url, true)

  send_statistics_data(server_url, true, true)

  bulk_sync_all_books(server_url, progress_callback)
end

return LegisUpload
