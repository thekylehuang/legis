local DocSettings = require("docsettings")
local logger = require("logger")

local LegisAnnotationReader = {}

local ReaderUI_ok, ReaderUI = nil, nil
local function get_live_ui()
  if ReaderUI_ok == nil then
    ReaderUI_ok, ReaderUI = pcall(require, "apps/reader/readerui")
  end
  return (ReaderUI_ok and ReaderUI and ReaderUI.instance) or nil
end

local function open_sidecar_readonly(doc_path)
  local sidecar = DocSettings:findSidecarFile(doc_path)
  if not sidecar then
    return nil
  end
  return DocSettings.openSettingsFile(sidecar)
end

function LegisAnnotationReader.getCurrentDocument()
  local ui = get_live_ui()

  if ui and ui.document and ui.document.file then
    return ui.document.file
  end

  return nil
end

function LegisAnnotationReader.getCurrentBookMd5()
  local ui = get_live_ui()
  if ui and ui.doc_settings then
    return ui.doc_settings:readSetting("partial_md5_checksum")
  end

  local current_doc = LegisAnnotationReader.getCurrentDocument()
  local ds = current_doc and open_sidecar_readonly(current_doc)
  return ds and ds:readSetting("partial_md5_checksum") or nil
end

function LegisAnnotationReader.getCurrentBookAnnotations()
  local ui = get_live_ui()
  local current_doc = LegisAnnotationReader.getCurrentDocument()

  if not current_doc then
    logger.dbg("[Legis] No document currently open")
    return nil
  end

  logger.dbg("[Legis] Reading annotations for:", current_doc)

  if ui and ui.doc_settings then
    logger.dbg("[Legis] Flushing doc settings to disk")
    ui.doc_settings:flush()
  end

  local doc_settings = (ui and ui.doc_settings) or open_sidecar_readonly(current_doc)
  if not doc_settings then
    logger.dbg("[Legis] No doc settings found for:", current_doc)
    return nil
  end

  local annotations = doc_settings:readSetting("annotations")
  if not annotations then
    logger.dbg("[Legis] No annotations found in doc settings")
    return nil
  end

  local total_pages = nil
  if ui and ui.document then
    total_pages = ui.document:getPageCount()
    logger.dbg("[Legis] Document has", total_pages, "total pages")
  else
    total_pages = doc_settings:readSetting("doc_pages")
  end

  logger.info("[Legis] Found", #annotations, "annotations for current book")
  return annotations, total_pages
end

function LegisAnnotationReader.getAnnotationsByBook()
  local annotations_by_book = {}

  local current_annotations, total_pages = LegisAnnotationReader.getCurrentBookAnnotations()

  if not current_annotations or #current_annotations == 0 then
    logger.dbg("[Legis] No annotations to sync")
    return annotations_by_book
  end

  local book_md5 = LegisAnnotationReader.getCurrentBookMd5()

  if not book_md5 then
    logger.warn("[Legis] Could not determine MD5 for current book, skipping annotations")
    return annotations_by_book
  end

  local cleaned_annotations =
    LegisAnnotationReader.cleanAnnotations(current_annotations, total_pages)

  annotations_by_book[book_md5] = cleaned_annotations
  logger.info("[Legis] Prepared", #cleaned_annotations, "annotations for book", book_md5)

  return annotations_by_book
end

function LegisAnnotationReader.cleanAnnotations(annotations, total_pages)
  local cleaned = {}
  for _, annotation in ipairs(annotations) do
    local cleaned_annotation = {
      datetime = annotation.datetime,
      drawer = annotation.drawer,
      color = annotation.color,
      text = annotation.text,
      note = annotation.note,
      chapter = annotation.chapter,
      pageno = annotation.pageno,
      page = annotation.page,
      total_pages = total_pages,
    }

    if annotation.datetime_updated then
      cleaned_annotation.datetime_updated = annotation.datetime_updated
    end
    if annotation.pos0 then
      cleaned_annotation.pos0 = annotation.pos0
    end
    if annotation.pos1 then
      cleaned_annotation.pos1 = annotation.pos1
    end

    table.insert(cleaned, cleaned_annotation)
  end
  return cleaned
end

function LegisAnnotationReader.getBookDataFromSidecar(file_path)
  if not file_path then
    return nil
  end

  local doc_settings = open_sidecar_readonly(file_path)
  if not doc_settings then
    return nil
  end

  local annotations = doc_settings:readSetting("annotations")
  if not annotations or #annotations == 0 then
    return nil
  end

  local md5 = doc_settings:readSetting("partial_md5_checksum")
  if not md5 then
    logger.warn("[Legis] No MD5 found in sidecar for:", file_path)
    return nil
  end

  local total_pages = doc_settings:readSetting("doc_pages")

  local doc_props = doc_settings:readSetting("doc_props")
  local stats = doc_settings:readSetting("stats")
  local percent_finished = doc_settings:readSetting("percent_finished")

  local book_metadata = {
    md5 = md5,
    title = (doc_props and doc_props.title) or "Unknown",
    authors = (doc_props and doc_props.authors) or "Unknown",
    series = doc_props and doc_props.series,
    language = doc_props and doc_props.language,
    pages = total_pages or 0,
    highlights = (stats and stats.highlights) or 0,
    notes = (stats and stats.notes) or 0,
    last_open = 0,
  }

  return md5, annotations, total_pages, book_metadata
end

function LegisAnnotationReader.getAnnotationsForBook(file_path)
  if not file_path then
    logger.warn("[Legis] No file path provided")
    return nil, nil
  end

  logger.dbg("[Legis] Reading annotations for:", file_path)

  local doc_settings = open_sidecar_readonly(file_path)
  if not doc_settings then
    logger.dbg("[Legis] No doc settings found for:", file_path)
    return nil, nil
  end

  local annotations = doc_settings:readSetting("annotations")
  if not annotations or #annotations == 0 then
    logger.dbg("[Legis] No annotations found in doc settings")
    return nil, nil
  end

  local total_pages = doc_settings:readSetting("doc_pages")

  logger.info("[Legis] Found", #annotations, "annotations for:", file_path)
  return annotations, total_pages
end

function LegisAnnotationReader.getMd5ForPath(file_path)
  if not file_path then
    return nil
  end

  local doc_settings = open_sidecar_readonly(file_path)
  if not doc_settings then
    return nil
  end

  local md5 = doc_settings:readSetting("partial_md5_checksum")

  if md5 then
    logger.dbg("[Legis] Found MD5 in sidecar:", md5)
  else
    logger.warn("[Legis] No MD5 checksum found in sidecar for:", file_path)
  end

  return md5
end

function LegisAnnotationReader.getFinishedByBook(include_history)
  local finished = {}

  local function add(doc_settings)
    if not doc_settings then
      return
    end
    local md5 = doc_settings:readSetting("partial_md5_checksum")
    local summary = doc_settings:readSetting("summary")
    if md5 and summary and summary.status then
      finished[md5] = summary.status == "complete"
    end
  end

  if include_history then
    local ReadHistory = require("readhistory")
    for _, entry in ipairs(ReadHistory.hist or {}) do
      if not entry.dim then
        local ok, err = pcall(function()
          add(open_sidecar_readonly(entry.file))
        end)
        if not ok then
          logger.warn("[Legis] Error reading status for:", entry.file, err)
        end
      end
    end
  end

  local ui = get_live_ui()
  if ui and ui.doc_settings then
    add(ui.doc_settings)
  end

  return finished
end

function LegisAnnotationReader.getAllBooksWithAnnotations()
  local ReadHistory = require("readhistory")

  logger.info("[Legis] Starting bulk annotation collection from reading history")

  local ui = get_live_ui()
  if ui and ui.doc_settings then
    logger.dbg("[Legis] Flushing currently open book's doc settings to disk")
    ui.doc_settings:flush()
  end

  if not ReadHistory.hist or #ReadHistory.hist == 0 then
    logger.info("[Legis] No books found in reading history")
    return {}
  end

  logger.info("[Legis] Found", #ReadHistory.hist, "books in reading history")

  local books_with_annotations = {}
  local processed_count = 0
  local skipped_count = 0
  local error_count = 0

  for _, history_entry in ipairs(ReadHistory.hist) do
    local file_path = history_entry.file
    processed_count = processed_count + 1

    if history_entry.dim then
      skipped_count = skipped_count + 1
      goto continue
    end

    local success, md5, annotations, total_pages, book_metadata =
      pcall(LegisAnnotationReader.getBookDataFromSidecar, file_path)

    if not success then
      logger.warn("[Legis] Error reading sidecar for:", file_path)
      error_count = error_count + 1
      goto continue
    end

    if not md5 or not annotations then
      skipped_count = skipped_count + 1
      goto continue
    end

    table.insert(books_with_annotations, {
      md5 = md5,
      file_path = file_path,
      annotations = annotations,
      total_pages = total_pages,
      annotation_count = #annotations,
      book_metadata = book_metadata,
    })
    logger.info("[Legis] Collected", #annotations, "annotations for:", book_metadata.title)

    ::continue::
  end

  logger.info(
    string.format(
      "[Legis] Bulk collection complete: %d books processed, %d with annotations, %d skipped, %d errors",
      processed_count,
      #books_with_annotations,
      skipped_count,
      error_count
    )
  )

  return books_with_annotations
end

return LegisAnnotationReader
