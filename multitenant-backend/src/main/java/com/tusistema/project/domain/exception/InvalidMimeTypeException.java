package com.tusistema.project.domain.exception;

public class InvalidMimeTypeException extends RuntimeException {

    public InvalidMimeTypeException(String mimeType) {
        super("File type " + mimeType + " is not allowed");
    }
}
