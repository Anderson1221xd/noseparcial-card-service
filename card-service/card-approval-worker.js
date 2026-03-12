const { DynamoDBClient } = require("@aws-sdk/client-dynamodb");
const { DynamoDBDocumentClient, PutCommand } = require("@aws-sdk/lib-dynamodb");
const { v4: uuidv4 } = require("uuid");

const dbClient = new DynamoDBClient({});
const docClient = DynamoDBDocumentClient.from(dbClient);

exports.handler = async (event) => {
    // SQS puede enviar múltiples mensajes a la vez (records)
    for (const record of event.Records) {
        try {
            const { userId, request } = JSON.parse(record.body);
            const cardId = uuidv4();
            const createdAt = new Date().toISOString();

            let balance = 0;
            let status = "ACTIVATED"; // Débito inicia activada

            // LÓGICA PARA TARJETA DE CRÉDITO
            if (request === "CREDIT") {
                const score = Math.floor(Math.random() * 101); // 0 a 100

                // Aplicación de la fórmula: 100 + (score / 100) * (10,000,000 - 100)
                balance = 100 + (score / 100) * (10000000 - 100);
                status = "PENDING"; // Crédito inicia pendiente
            }

            const cardParams = {
                TableName: "card-table",
                Item: {
                    uuid: cardId,
                    user_id: userId,
                    type: request,
                    status: status,
                    balance: balance,
                    createdAt: createdAt
                }
            };

            await docClient.send(new PutCommand(cardParams));
            console.log(`Tarjeta ${request} creada para usuario ${userId} con saldo: ${balance}`);

        } catch (error) {
            console.error("Error procesando mensaje de SQS:", error);
            // Si hay error, el mensaje vuelve a la cola o va a la DLQ
            throw error;
        }
    }
};