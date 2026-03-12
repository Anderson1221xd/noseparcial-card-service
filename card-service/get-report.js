const { DynamoDBClient, QueryCommand } = require("@aws-sdk/client-dynamodb");
const { S3Client, PutObjectCommand } = require("@aws-sdk/client-s3");

const dbClient = new DynamoDBClient({});
const s3Client = new S3Client({});

exports.handler = async (event) => {
    const { cardId } = event.pathParameters;

    // 1. Consultar transacciones de la tarjeta
    const params = {
        TableName: "transaction-table",
        KeyConditionExpression: "cardId = :id",
        ExpressionAttributeValues: { ":id": { S: cardId } }
    };

    const data = await dbClient.send(new QueryCommand(params));

    // 2. Convertir a CSV
    let csvContent = "ID,Monto,Comercio,Fecha\n";
    data.Items.forEach(item => {
        csvContent += `${item.uuid.S},${item.amount.N},${item.merchant.S},${item.createdAt.S}\n`;
    });

    const reportName = `report-${cardId}-${Date.now()}.csv`;

    // 3. Subir a S3
    await s3Client.send(new PutObjectCommand({
        Bucket: process.env.REPORTS_BUCKET,
        Key: reportName,
        Body: csvContent,
        ContentType: "text/csv"
    }));

    return {
        statusCode: 200,
        body: JSON.stringify({ message: "Reporte generado", url: `s3://${process.env.REPORTS_BUCKET}/${reportName}` })
    };
};