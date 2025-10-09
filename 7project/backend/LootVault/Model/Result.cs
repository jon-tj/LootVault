namespace LootVault.Model;

public class Result
{
    public bool isSuccess { get; set; }
    public string? Error { get; set; }
    public string? Message { get; set; }

    public static Result Success(string? message = null)
    {
        return new Result { isSuccess = true, Message = message };
    }

    public static Result Failure(string error)
    {
        return new Result { isSuccess = false, Error = error };
    }
}
