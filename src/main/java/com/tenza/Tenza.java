package com.tenza;

import java.util.Scanner;
import java.nio.file.Path;

public class Tenza {

    public static void main(String[] args) {

        Scanner scanner = new Scanner(System.in);

        ReceiptService receiptService =
                new ReceiptService(Path.of("receipts"));

        UserInterface userInterface =
                new UserInterface(scanner, receiptService);

        userInterface.displayHomeScreen();

        scanner.close();
    }
}