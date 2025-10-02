export const PriceTag = ({ price, priceBeforeCampaign = -1, currency="kr" }) => {
  const styles = {
    beforePrice: {
      textDecoration: "line-through",
      color: "red",
      backgroundColor: "#fde",
      padding:"0.3em",
      marginLeft: "0.5em"
    },
    currentPrice: {
      color: "#123",
      fontWeight: "bold"
    }
  };

  return (
    <div>
      <span style={styles.currentPrice}>
        {price}&nbsp;{currency}
      </span>

      {priceBeforeCampaign > -1 && (
        <span style={styles.beforePrice}>
          {priceBeforeCampaign}&nbsp;{currency}
        </span>
      )}
    </div>
  );
};
