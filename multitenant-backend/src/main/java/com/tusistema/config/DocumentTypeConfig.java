package com.tusistema.config;

import java.util.List;
import java.util.Map;

public final class DocumentTypeConfig {

    private DocumentTypeConfig() {}

    private static final Map<String, List<DocumentTypeInfo>> DOCUMENT_TYPES = Map.of(
        "MX", List.of(
            new DocumentTypeInfo("RFC", "Registro Federal de Contribuyentes"),
            new DocumentTypeInfo("CURP", "Clave Unica de Registro de Poblacion"),
            new DocumentTypeInfo("INE", "Credencial del INE")
        ),
        "CO", List.of(
            new DocumentTypeInfo("NIT", "Numero de Identificacion Tributaria"),
            new DocumentTypeInfo("CC", "Cedula de Ciudadania"),
            new DocumentTypeInfo("CE", "Cedula de Extranjeria")
        ),
        "AR", List.of(
            new DocumentTypeInfo("CUIT", "Clave Unica de Identificacion Tributaria"),
            new DocumentTypeInfo("CUIL", "Clave Unica de Identificacion Laboral"),
            new DocumentTypeInfo("DNI", "Documento Nacional de Identidad")
        ),
        "CL", List.of(
            new DocumentTypeInfo("RUT", "Rol Unico Tributario"),
            new DocumentTypeInfo("RUT Empresa", "RUT Empresa")
        ),
        "PE", List.of(
            new DocumentTypeInfo("RUC", "Registro Unico de Contribuyentes"),
            new DocumentTypeInfo("DNI", "Documento Nacional de Identidad"),
            new DocumentTypeInfo("CE", "Carnet de Extranjeria")
        ),
        "BR", List.of(
            new DocumentTypeInfo("CNPJ", "Cadastro Nacional da Pessoa Juridica"),
            new DocumentTypeInfo("CPF", "Cadastro de Pessoas Fisicas"),
            new DocumentTypeInfo("RG", "Registro Geral")
        ),
        "EC", List.of(
            new DocumentTypeInfo("RUC", "Registro Unico de Contribuyentes"),
            new DocumentTypeInfo("CI", "Cedula de Identidad")
        ),
        "UY", List.of(
            new DocumentTypeInfo("RUT", "Registro Unico Tributario"),
            new DocumentTypeInfo("CI", "Cedula de Identidad")
        ),
        "DO", List.of(
            new DocumentTypeInfo("RNC", "Registro Nacional del Contribuyente"),
            new DocumentTypeInfo("CED", "Cedula de Identidad")
        )
    );

    public static List<DocumentTypeInfo> forCountry(String countryCode) {
        return DOCUMENT_TYPES.getOrDefault(countryCode.toUpperCase(), List.of(
            new DocumentTypeInfo("RUC", "Registro Unico de Contribuyentes"),
            new DocumentTypeInfo("CI", "Cedula de Identidad")
        ));
    }

    public static Map<String, List<DocumentTypeInfo>> all() {
        return DOCUMENT_TYPES;
    }

    public record DocumentTypeInfo(String code, String description) {}
}
