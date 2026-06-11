package com.tusistema.project.infrastructure.web.controller;

import com.tusistema.project.infrastructure.web.dto.HoursTrackingRow;
import com.tusistema.project.infrastructure.web.dto.PageResponse;
import io.swagger.v3.oas.annotations.Operation;
import org.apache.poi.ss.usermodel.*;
import org.apache.poi.xssf.usermodel.XSSFWorkbook;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.r2dbc.core.DatabaseClient;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import reactor.core.publisher.Mono;

import java.io.ByteArrayOutputStream;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/reports")
public class ReportController {

    private final DatabaseClient databaseClient;

    public ReportController(DatabaseClient databaseClient) {
        this.databaseClient = databaseClient;
    }

    @GetMapping("/hours-tracking")
    @PreAuthorize("isAuthenticated()")
    @Operation(summary = "Reporte de seguimiento de horas con filtros y paginación")
    public Mono<PageResponse<HoursTrackingRow>> getHoursTracking(
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDate,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate endDate,
            @RequestParam(required = false) UUID projectId,
            @RequestParam(required = false) String userId,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "50") int size) {

        if (page < 0) page = 0;
        if (size <= 0) size = 50;
        final int pageFinal = page;
        final int sizeFinal = size;

        var where = new StringBuilder(" WHERE 1=1");
        if (startDate != null) where.append(" AND tte.created_at::date >= :startDate");
        if (endDate != null) where.append(" AND tte.created_at::date < :endDate::date + 1");
        if (projectId != null) where.append(" AND p.id = :projectId");
        if (userId != null && !userId.isBlank()) where.append(" AND tte.user_id = :userId");

        String from = " FROM task_time_entries tte"
                + " JOIN project_tasks pt ON pt.id = tte.task_id"
                + " JOIN projects p ON p.id = pt.project_id";

        String select = "SELECT p.name AS project_name, pt.title AS task_title,"
                + " tte.comment AS activity, tte.user_id, tte.created_at,"
                + " tte.time_spent_minutes, pt.estimated_hours,"
                + " pt.start_date AS task_created_at, pt.due_date AS task_due_date";

        String countSql = "SELECT COUNT(*)" + from + where;
        String dataSql = select + from + where + " ORDER BY tte.created_at DESC LIMIT :size OFFSET :offset";

        var countSpec = databaseClient.sql(countSql);
        var dataSpec = databaseClient.sql(dataSql);

        if (startDate != null) {
            countSpec = countSpec.bind("startDate", startDate);
            dataSpec = dataSpec.bind("startDate", startDate);
        }
        if (endDate != null) {
            countSpec = countSpec.bind("endDate", endDate);
            dataSpec = dataSpec.bind("endDate", endDate);
        }
        if (projectId != null) {
            countSpec = countSpec.bind("projectId", projectId);
            dataSpec = dataSpec.bind("projectId", projectId);
        }
        if (userId != null && !userId.isBlank()) {
            countSpec = countSpec.bind("userId", userId);
            dataSpec = dataSpec.bind("userId", userId);
        }

        dataSpec = dataSpec.bind("size", sizeFinal).bind("offset", (long) pageFinal * sizeFinal);

        Mono<Long> countMono = countSpec.fetch().one()
                .map(row -> ((Number) row.get("count")).longValue());

        Mono<List<HoursTrackingRow>> dataMono = dataSpec.fetch().all()
                .map(HoursTrackingRow::fromRow)
                .collectList();

        return Mono.zip(countMono, dataMono)
                .map(tuple -> {
                    long total = tuple.getT1();
                    List<HoursTrackingRow> rows = tuple.getT2();
                    int totalPages = (int) Math.ceil((double) total / sizeFinal);
                    return new PageResponse<>(rows, pageFinal, sizeFinal, total, totalPages);
                });
    }

    @GetMapping("/hours-tracking/export")
    @PreAuthorize("isAuthenticated()")
    @Operation(summary = "Exportar reporte de horas a Excel")
    public Mono<ResponseEntity<byte[]>> exportHoursTracking(
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDate,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate endDate,
            @RequestParam(required = false) UUID projectId,
            @RequestParam(required = false) String userId) {

        var sql = new StringBuilder("""
            SELECT p.name AS project_name,
                   pt.title AS task_title,
                   tte.comment AS activity,
                   tte.user_id,
                   tte.created_at,
                   tte.time_spent_minutes,
                   pt.estimated_hours,
                   pt.start_date AS task_created_at,
                   pt.due_date AS task_due_date
            FROM task_time_entries tte
            JOIN project_tasks pt ON pt.id = tte.task_id
            JOIN projects p ON p.id = pt.project_id
            WHERE 1=1
            """);

        if (startDate != null) sql.append(" AND tte.created_at::date >= :startDate");
        if (endDate != null) sql.append(" AND tte.created_at::date < :endDate::date + 1");
        if (projectId != null) sql.append(" AND p.id = :projectId");
        if (userId != null && !userId.isBlank()) sql.append(" AND tte.user_id = :userId");

        sql.append(" ORDER BY tte.created_at DESC");

        var spec = databaseClient.sql(sql.toString());
        if (startDate != null) spec = spec.bind("startDate", startDate);
        if (endDate != null) spec = spec.bind("endDate", endDate);
        if (projectId != null) spec = spec.bind("projectId", projectId);
        if (userId != null && !userId.isBlank()) spec = spec.bind("userId", userId);

        return spec.fetch().all().map(HoursTrackingRow::fromRow)
                .collectList()
                .map(this::buildExcel)
                .map(bytes -> ResponseEntity.ok()
                        .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=reporte-horas.xlsx")
                        .contentType(MediaType.parseMediaType(
                                "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"))
                        .body(bytes));
    }

    private byte[] buildExcel(List<HoursTrackingRow> rows) {
        try (XSSFWorkbook workbook = new XSSFWorkbook()) {
            Sheet sheet = workbook.createSheet("Seguimiento de Horas");

            String[] headers = {"Proyecto", "Tarea", "Actividad", "Usuario", "Fecha y Hora",
                    "Horas Reportadas", "% Avance", "Fecha Inicio", "Fecha Entrega"};

            CellStyle headerStyle = workbook.createCellStyle();
            headerStyle.setFillForegroundColor(IndexedColors.LIGHT_BLUE.getIndex());
            headerStyle.setFillPattern(FillPatternType.SOLID_FOREGROUND);
            Font headerFont = workbook.createFont();
            headerFont.setBold(true);
            headerStyle.setFont(headerFont);

            Row headerRow = sheet.createRow(0);
            for (int i = 0; i < headers.length; i++) {
                Cell cell = headerRow.createCell(i);
                cell.setCellValue(headers[i]);
                cell.setCellStyle(headerStyle);
            }

            int rowIdx = 1;
            for (HoursTrackingRow row : rows) {
                Row r = sheet.createRow(rowIdx++);
                r.createCell(0).setCellValue(row.projectName() != null ? row.projectName() : "");
                r.createCell(1).setCellValue(row.taskTitle() != null ? row.taskTitle() : "");
                r.createCell(2).setCellValue(row.activity() != null ? row.activity() : "");
                r.createCell(3).setCellValue(row.userId() != null ? row.userId() : "");
                r.createCell(4).setCellValue(row.createdAt() != null ? row.createdAt().toString() : "");
                double hours = row.timeSpentMinutes() != null ? row.timeSpentMinutes() / 60.0 : 0;
                r.createCell(5).setCellValue(hours);
                if (row.percentage() != null) {
                    r.createCell(6).setCellValue(row.percentage());
                } else {
                    r.createCell(6).setCellValue("");
                }
                r.createCell(7).setCellValue(row.taskCreatedAt() != null ? row.taskCreatedAt().toString() : "");
                r.createCell(8).setCellValue(row.taskDueDate() != null ? row.taskDueDate().toString() : "");
            }

            for (int i = 0; i < headers.length; i++) {
                sheet.autoSizeColumn(i);
            }

            ByteArrayOutputStream out = new ByteArrayOutputStream();
            workbook.write(out);
            return out.toByteArray();
        } catch (Exception e) {
            throw new RuntimeException("Error generating Excel report", e);
        }
    }
}
