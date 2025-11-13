export const PriceTag = ({ price, priceBeforeCampaign = -1, currency = "USD", bold = true }) => {
  const styles = {
    beforePrice: {
      textDecoration: "line-through",
      color: "red",
      backgroundColor: "#fde",
      padding: "0.3em",
      marginLeft: "0.5em"
    },
    currentPrice: {
      color: "#123",
      fontWeight: bold ? "bold" : "normal"
    }
  };

  return (
    <div>
      <span style={styles.currentPrice}>
        {(price).toFixed(2)}&nbsp;{currency}
      </span>

      {priceBeforeCampaign > -1 && (
        <span style={styles.beforePrice}>
          {(priceBeforeCampaign).toFixed(2)}&nbsp;{currency}
        </span>
      )}
    </div>
  );
};
