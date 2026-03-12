const { DynamoDBClient } = require("@aws-sdk/client-dynamodb");
const { DynamoDBDocumentClient, GetCommand, UpdateCommand, PutCommand } = require("@aws-sdk/lib-dynamodb");
const { SQSClient, SendMessageCommand } = require("@aws-sdk/client-sqs"); // Nuevo
const { v4: uuidv4 } = require("uuid");

const client = new DynamoDBClient({});
const docClient = DynamoDBDocumentClient.from(client);
const sqsClient = new SQSClient({}); // Nuevo

exports.handler = async (event) => {
    try {
        const { cardId, merchant, amount } = JSON.parse(event.body);

        // 1. Obtener los datos de la tarjeta
        const cardData = await docClient.send(new GetCommand({
            TableName: "card-table",
            Key: { uuid: cardId }
        }));

        if (!cardData.Item) {
            return { statusCode: 404, body: JSON.stringify({ error: "Tarjeta no encontrada" }) };
        }

        const card = cardData.Item;
        let newBalance = 0;

        // 2. REGLAS DE NEGOCIO
        if (card.type === "DEBIT") {
            if (card.balance < amount) {
                return { statusCode: 400, body: JSON.stringify({ error: "Saldo insuficiente" }) };
            }
            newBalance = card.balance - amount;
        } else if (card.type === "CREDIT") {
            if (amount > card.balance) {
                return { statusCode: 400, body: JSON.stringify({ error: "Límite de crédito excedido" }) };
            }
            newBalance = card.balance - amount;
        }

        // 3. ACTUALIZAR SALDO
        await docClient.send(new UpdateCommand({
            TableName: "card-table",
            Key: { uuid: cardId },
            UpdateExpression: "set balance = :b",
            ExpressionAttributeValues: { ":b": newBalance }
        }));

        // 4. REGISTRAR LA TRANSACCIÓN
        await docClient.send(new PutCommand({
            TableName: "transaction-table",
            Item: {
                uuid: uuidv4(),
                cardId: cardId,
                amount: amount,
                merchant: merchant,
                type: "PURCHASE",
                createdAt: new Date().toISOString()
            }
        }));

        // 5. DISPARAR NOTIFICACIÓN (Nuevo)
        await sqsClient.send(new SendMessageCommand({
            QueueUrl: process.env.NOTIFICATION_QUEUE_URL, // Se pasa por Terraform
            MessageBody: JSON.stringify({
                type: "TRANSACTION.PURCHASE",
                data: {
                    date: new Date().toISOString(),
                    merchant: merchant,
                    cardId: cardId,
                    amount: amount
                }
            })
        }));

        return {
            statusCode: 200,
            body: JSON.stringify({ message: "Compra exitosa y notificación enviada", nuevoSaldo: newBalance })
        };

    } catch (error) {
        return { statusCode: 500, body: JSON.stringify({ error: error.message }) };
    }
};