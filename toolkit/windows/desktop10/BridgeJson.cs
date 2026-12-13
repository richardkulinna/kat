using System;
using System.Collections.Generic;
using System.Text.Json;
using System.Text.Json.Serialization;

// The v8 bridge distinguishes JSON int32, int64 and nested dictionaries.
// System.Text.Json would otherwise return JsonElement for every untyped value.
namespace System.Web.Script.Serialization;

internal sealed class JavaScriptSerializer
{
    internal int MaxJsonLength { get; set; } = 2_097_152;
    internal int RecursionLimit { get; set; } = 100;
    private static readonly JsonSerializerOptions Default = CreateOptions(100);
    private static JsonSerializerOptions CreateOptions(int depth) => new()
    {
        MaxDepth = depth,
        IncludeFields = true,
        Converters = { new MessageValue() }
    };
    private JsonSerializerOptions Options => RecursionLimit == 100 ? Default : CreateOptions(RecursionLimit);

    internal T Deserialize<T>(string text)
    {
        if (text.Length > MaxJsonLength) throw new ArgumentException("Message too large.");
        try { return JsonSerializer.Deserialize<T>(text, Options)!; }
        catch (JsonException malformed) { throw new ArgumentException("Invalid JSON.", malformed); }
    }

    internal object DeserializeObject(string text) => Deserialize<object>(text);

    internal string Serialize(object value)
    {
        var result = JsonSerializer.Serialize(value, Options);
        if (result.Length > MaxJsonLength) throw new InvalidOperationException("Message too large.");
        return result;
    }

    private sealed class MessageValue : JsonConverter<object>
    {
        public override object? Read(ref Utf8JsonReader reader, Type typeToConvert, JsonSerializerOptions options)
        {
            switch (reader.TokenType)
            {
                case JsonTokenType.StartObject: return JsonSerializer.Deserialize<Dictionary<string, object>>(ref reader, options);
                case JsonTokenType.StartArray: return JsonSerializer.Deserialize<object[]>(ref reader, options);
                case JsonTokenType.String: return reader.GetString();
                case JsonTokenType.Number:
                    if (reader.TryGetInt32(out int small)) return small;
                    if (reader.TryGetInt64(out long large)) return large;
                    return reader.GetDouble();
                case JsonTokenType.True: return true;
                case JsonTokenType.False: return false;
                case JsonTokenType.Null: return null;
                default: throw new JsonException();
            }
        }

        public override void Write(Utf8JsonWriter writer, object value, JsonSerializerOptions options)
        {
            if (value.GetType() == typeof(object)) { writer.WriteStartObject(); writer.WriteEndObject(); }
            else JsonSerializer.Serialize(writer, value, value.GetType(), options);
        }
    }
}
