package com.tenza;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardOpenOption;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;

public class ReceiptService {

    private Path receiptDirectory;

    public ReceiptService(Path receiptDirectory) {
        this.receiptDirectory = receiptDirectory;
    }

    public void saveReceipt(Order order) {

        order.validateForCheckout();

        try {

            Files.createDirectories(receiptDirectory);

            String fileName = generateFileName(
                    order.getOrderDateTime());

            Path filePath = receiptDirectory.resolve(fileName);

            String receipt = formatReceipt(order);

            Files.writeString(
                    filePath,
                    receipt,
                    StandardOpenOption.CREATE_NEW
            );

        } catch (IOException e) {

            throw new IllegalStateException(
                    "Unable to save receipt.", e);
        }
    }

    private String generateFileName(LocalDateTime dateTime) {

        DateTimeFormatter formatter =
                DateTimeFormatter.ofPattern("yyyyMMdd-HHmmss");

        return dateTime.format(formatter) + ".txt";
    }

    private String formatReceipt(Order order) {
        return order.getOrderDetails();
    }
}